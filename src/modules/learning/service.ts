import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db/client.js";
import {
  interviewReports,
  interviewSessions,
  interviewTargets,
  turnEvaluations
} from "../../db/schema/interview.js";
import {
  learningPathModuleAttempts,
  learningPaths,
  type LearningPathModuleSnapshot,
  type LearningPathSubmissionSnapshot,
  type LearningPathTestItemSnapshot
} from "../../db/schema/learning.js";
import { sha256Hex } from "../../lib/crypto.js";
import { AppError } from "../../lib/errors.js";
import { roundTo } from "../../lib/math.js";
import { recordActivity } from "../../services/activity.js";
import {
  AiServiceError,
  generateLearningPathWithAi,
  gradeLearningPathTestWithAi,
  mapBeExperienceLevelToAi,
  mapBeLocaleToAiLanguage,
  type AiLearningPathGradeResponse
} from "../../services/ai-service.client.js";
import { writeAuditLog } from "../../services/audit.js";
import { checkIdempotency, saveIdempotencyRecord } from "../../services/idempotency.js";
import type { GenerateLearningPathInput, SubmitModuleAttemptInput } from "./schemas.js";

export const MIN_EVALUATED_ANSWERS_FOR_LEARNING_PATH = 2;
export const MIN_RECURRING_MISTAKE_OBSERVATIONS = 2;
export const MAX_BASELINE_LEARNING_MODULES = 3;
export const LEARNING_PATH_POLICY_VERSION = "lp-policy-v1";

const activeLearningPathGenerations = new Set<string>();
const activeModuleAttemptSubmissions = new Set<string>();

const CANONICAL_AI_DIMENSIONS = [
  "situation",
  "task",
  "action",
  "result",
  "relevance",
  "communication_clarity"
] as const;

type PathRow = typeof learningPaths.$inferSelect;
type ModuleAttemptRow = typeof learningPathModuleAttempts.$inferSelect;

export type SanitizedLearningPathTestItem = Omit<
  LearningPathTestItemSnapshot,
  "correct_option_id" | "explanation" | "expected_elements"
>;

export type SanitizedLearningPathModule = Omit<LearningPathModuleSnapshot, "test_items"> & {
  test_items: SanitizedLearningPathTestItem[];
  status: "not_started" | "in_progress" | "passed";
  attempt_count: number;
  best_score_percentage: number | null;
  latest_score_percentage: number | null;
  latest_passed: boolean | null;
  last_attempted_at: string | null;
};

/**
 * Redacts all server-side answer keys and hidden grading hints before sending test items to FE.
 */
export function sanitizeTestItemForClient(
  item: LearningPathTestItemSnapshot
): SanitizedLearningPathTestItem {
  const {
    correct_option_id: _secretKey,
    explanation: _secretExp,
    expected_elements: _secretElements,
    ...publicFields
  } = item;
  return publicFields;
}

/**
 * Defensive redaction ensuring no private answer keys or signing tokens leak in grading DTOs.
 */
export function sanitizeGradeResultForClient(
  raw: Record<string, unknown>
): Record<string, unknown> {
  const {
    answer_key_token: _tok,
    correct_option_id: _key,
    expected_elements: _el,
    ...safe
  } = raw;
  return safe;
}

export function sanitizePathModulesForClient(
  modules: LearningPathModuleSnapshot[],
  attempts: ModuleAttemptRow[]
): SanitizedLearningPathModule[] {
  const attemptsByModule = new Map<string, ModuleAttemptRow[]>();
  for (const att of attempts) {
    const list = attemptsByModule.get(att.moduleId) ?? [];
    list.push(att);
    attemptsByModule.set(att.moduleId, list);
  }

  return [...modules]
    .sort((a, b) => a.order - b.order)
    .map((mod) => {
      const modAttempts = (attemptsByModule.get(mod.module_id) ?? []).sort(
        (a, b) => b.attemptNumber - a.attemptNumber
      );
      const latest = modAttempts[0] ?? null;
      const passedAny = modAttempts.some((a) => a.passed);
      const bestScore =
        modAttempts.length > 0
          ? Math.max(...modAttempts.map((a) => a.scorePercentage))
          : null;

      return {
        module_id: mod.module_id,
        order: mod.order,
        title: mod.title,
        target_dimension: mod.target_dimension,
        priority: mod.priority,
        objective: mod.objective,
        estimated_minutes: mod.estimated_minutes,
        pass_threshold_score: mod.pass_threshold_score,
        practice_tips: mod.practice_tips,
        test_items: mod.test_items.map(sanitizeTestItemForClient),
        status: passedAny ? "passed" : modAttempts.length > 0 ? "in_progress" : "not_started",
        attempt_count: modAttempts.length,
        best_score_percentage: bestScore !== null ? roundTo(bestScore, 2) : null,
        latest_score_percentage: latest ? roundTo(latest.scorePercentage, 2) : null,
        latest_passed: latest ? latest.passed : null,
        last_attempted_at: latest ? latest.createdAt.toISOString() : null
      };
    });
}

function normalizeDimensionKey(rawKey: string): string | null {
  const normalized = rawKey.trim().toLowerCase();
  if (normalized === "clarity") return "communication_clarity";
  if ((CANONICAL_AI_DIMENSIONS as readonly string[]).includes(normalized)) {
    return normalized;
  }
  return null;
}

export type EvaluationEvidenceSummary = {
  eligible: boolean;
  status: "eligible" | "needs_interview_data";
  min_evaluated_answers: number;
  actual_evaluated_answers: number;
  completed_sessions: number;
  target_id: string | null;
  latest_session_id: string | null;
  latest_report_id: string | null;
  source_evaluation_ids: string[];
  target_role: string | null;
  experience_level: string | null;
  locale: string;
  dimension_scores: Record<string, number>;
  weak_dimensions: string[];
  recurring_mistakes: string[];
  reason: string | null;
};

/**
 * Pure helper to compute recurring mistakes strictly from independent observations
 * (each normalized mistake must appear in >= MIN_RECURRING_MISTAKE_OBSERVATIONS distinct valid turns).
 */
export function extractRecurringMistakes(
  turnObservations: Array<{ weaknesses?: string[] | null; missingAspects?: string[] | null }>
): string[] {
  const counts = new Map<string, { label: string; count: number }>();
  for (const obs of turnObservations) {
    const seenInTurn = new Set<string>();
    for (const raw of [...(obs.weaknesses ?? []), ...(obs.missingAspects ?? [])]) {
      const cleaned = raw.trim();
      if (cleaned.length < 4) continue;
      const key = cleaned.toLowerCase();
      if (seenInTurn.has(key)) continue;
      seenInTurn.add(key);
      const entry = counts.get(key) ?? { label: cleaned, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }

  return Array.from(counts.values())
    .filter((entry) => entry.count >= MIN_RECURRING_MISTAKE_OBSERVATIONS)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((entry) => entry.label);
}

export async function evaluateUserLearningPathEligibility(
  userId: string,
  preferredSessionId?: string,
  preferredTargetId?: string
): Promise<EvaluationEvidenceSummary> {
  const [targets, sessions, evaluations, reports] = await Promise.all([
    db
      .select()
      .from(interviewTargets)
      .where(eq(interviewTargets.userId, userId))
      .orderBy(desc(interviewTargets.isDefault), desc(interviewTargets.createdAt)),
    db
      .select()
      .from(interviewSessions)
      .where(eq(interviewSessions.userId, userId))
      .orderBy(desc(interviewSessions.createdAt)),
    db
      .select()
      .from(turnEvaluations)
      .where(eq(turnEvaluations.userId, userId))
      .orderBy(desc(turnEvaluations.createdAt)),
    db
      .select()
      .from(interviewReports)
      .where(eq(interviewReports.userId, userId))
      .orderBy(desc(interviewReports.createdAt))
  ]);

  if (preferredTargetId) {
    const ownedTarget = targets.find((t) => t.id === preferredTargetId);
    if (!ownedTarget) {
      throw new AppError("TARGET_NOT_FOUND", 404, "Interview target was not found.");
    }
  }

  let preferredSession = null;
  if (preferredSessionId) {
    preferredSession = sessions.find((s) => s.id === preferredSessionId) ?? null;
    if (!preferredSession) {
      throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
    }
    if (
      preferredTargetId &&
      preferredSession.interviewTargetId &&
      preferredSession.interviewTargetId !== preferredTargetId
    ) {
      throw new AppError(
        "VALIDATION_ERROR",
        400,
        "Selected session does not belong to the specified interview target."
      );
    }
  }

  const resolvedTargetId =
    preferredTargetId ?? preferredSession?.interviewTargetId ?? null;

  const targetSessions = resolvedTargetId
    ? sessions.filter((s) => s.interviewTargetId === resolvedTargetId)
    : sessions;

  // Baseline ADR-004: only COMPLETED interview sessions qualify as valid evidence sources.
  const completedSessions = targetSessions.filter((s) => s.status === "completed");
  const completedSessionIds = new Set(completedSessions.map((s) => s.id));

  // Only valid AI evaluations with SUFFICIENT evidence from completed sessions qualify.
  const validAiEvaluations = evaluations.filter(
    (ev) =>
      ev.evaluatorSource === "ai_service" &&
      ev.status === "SUFFICIENT" &&
      completedSessionIds.has(ev.sessionId)
  );

  const scopedEvaluations = preferredSessionId
    ? preferredSession?.status === "completed"
      ? validAiEvaluations.filter((ev) => ev.sessionId === preferredSessionId)
      : []
    : validAiEvaluations;

  // Count distinct evaluated turns with valid sufficient AI evaluations
  const latestByTurn = new Map<string, (typeof scopedEvaluations)[number]>();
  for (const ev of scopedEvaluations) {
    if (!latestByTurn.has(ev.turnId)) {
      latestByTurn.set(ev.turnId, ev);
    }
  }
  const distinctTurnEvals = Array.from(latestByTurn.values());
  const actualEvaluatedAnswers = distinctTurnEvals.length;
  const sourceEvaluationIds = distinctTurnEvals.map((ev) => ev.id).sort();

  const anchorSession =
    (preferredSession && preferredSession.status === "completed" ? preferredSession : null) ??
    completedSessions.find((s) => distinctTurnEvals.some((e) => e.sessionId === s.id)) ??
    completedSessions[0] ??
    null;

  const effectiveTargetId =
    resolvedTargetId ?? anchorSession?.interviewTargetId ?? targets[0]?.id ?? null;

  const anchorReport = anchorSession
    ? (reports.find((r) => r.sessionId === anchorSession.id && r.status === "completed") ?? null)
    : null;

  const dimBuckets: Record<string, { sum: number; count: number }> = {};

  for (const ev of distinctTurnEvals) {
    for (const [rawDim, res] of Object.entries(ev.dimensionResultsJson ?? {})) {
      const dim = normalizeDimensionKey(rawDim);
      if (!dim) continue;
      if (typeof res?.level === "number" && Number.isFinite(res.level)) {
        const maxScore = res.max_score > 0 ? res.max_score : 100;
        const normalized = maxScore === 100 ? res.level : (res.level / maxScore) * 100;
        const bucket = dimBuckets[dim] ?? { sum: 0, count: 0 };
        bucket.sum += normalized;
        bucket.count += 1;
        dimBuckets[dim] = bucket;
      }
    }
  }

  if (anchorReport) {
    for (const [rawDim, score] of Object.entries(anchorReport.dimensionScoresJson ?? {})) {
      const dim = normalizeDimensionKey(rawDim);
      if (dim && typeof score === "number" && Number.isFinite(score) && !dimBuckets[dim]) {
        dimBuckets[dim] = { sum: score, count: 1 };
      }
    }
  }

  const dimensionScores: Record<string, number> = {};
  for (const [dim, bucket] of Object.entries(dimBuckets)) {
    dimensionScores[dim] = roundTo(bucket.sum / bucket.count, 2);
  }

  // Every focus dimension must come strictly from observed dimension evidence (max 3).
  const weakDimensions = Object.entries(dimensionScores)
    .sort((a, b) => a[1] - b[1])
    .filter(([, score], idx) => score < 75 || idx < 2)
    .slice(0, MAX_BASELINE_LEARNING_MODULES)
    .map(([dim]) => dim);

  // Recurring mistakes require >= 2 independent valid turn observations.
  const recurringMistakes = extractRecurringMistakes(
    distinctTurnEvals.map((ev) => ({
      weaknesses: ev.weaknessesJson,
      missingAspects: ev.missingAspectsJson
    }))
  );

  const hasCompletedSession =
    completedSessions.length >= 1 &&
    (!preferredSession || preferredSession.status === "completed");

  const eligible =
    hasCompletedSession &&
    actualEvaluatedAnswers >= MIN_EVALUATED_ANSWERS_FOR_LEARNING_PATH &&
    anchorSession !== null &&
    effectiveTargetId !== null;

  const reason = eligible
    ? null
    : effectiveTargetId === null
      ? "Tentukan Career Target terlebih dahulu sebelum menyusun Personalized Learning Path."
      : !hasCompletedSession
        ? "Selesaikan minimal satu sesi wawancara untuk target ini sebelum menyusun Personalized Learning Path."
        : actualEvaluatedAnswers === 0
          ? "Belum ada jawaban wawancara dengan bukti evaluasi yang memadai. Selesaikan sesi latihan terlebih dahulu."
          : `Diperlukan minimal ${MIN_EVALUATED_ANSWERS_FOR_LEARNING_PATH} jawaban wawancara berbeda dengan evaluasi valid dan bukti memadai (saat ini ${actualEvaluatedAnswers}).`;

  return {
    eligible,
    status: eligible ? "eligible" : "needs_interview_data",
    min_evaluated_answers: MIN_EVALUATED_ANSWERS_FOR_LEARNING_PATH,
    actual_evaluated_answers: actualEvaluatedAnswers,
    completed_sessions: completedSessions.length,
    target_id: effectiveTargetId,
    latest_session_id: anchorSession?.id ?? null,
    latest_report_id: anchorReport?.id ?? null,
    source_evaluation_ids: sourceEvaluationIds,
    target_role: anchorSession?.targetRole ?? null,
    experience_level: anchorSession?.experienceLevel ?? null,
    locale: anchorSession?.locale ?? "id-ID",
    dimension_scores: dimensionScores,
    weak_dimensions: weakDimensions,
    recurring_mistakes: recurringMistakes,
    reason
  };
}

function formatLearningPath(path: PathRow, attempts: ModuleAttemptRow[]) {
  const modules = sanitizePathModulesForClient(path.modulesSnapshotJson, attempts);
  const passedModules = modules.filter((m) => m.status === "passed").length;
  const totalModules = modules.length;

  return {
    id: path.id,
    target_id: path.targetId,
    ai_path_id: path.aiPathId,
    status: path.status,
    source_session_id: path.sourceSessionId,
    source_report_id: path.sourceReportId,
    target_role: path.targetRole,
    experience_level: path.experienceLevel,
    locale: path.locale,
    summary: path.summary,
    focus_dimensions: path.focusDimensionsJson,
    estimated_total_minutes: path.estimatedTotalMinutes,
    source: path.source,
    evidence_summary: {
      actual_evaluated_answers:
        typeof path.evidenceSummaryJson?.actual_evaluated_answers === "number"
          ? path.evidenceSummaryJson.actual_evaluated_answers
          : null,
      completed_sessions:
        typeof path.evidenceSummaryJson?.completed_sessions === "number"
          ? path.evidenceSummaryJson.completed_sessions
          : null,
      weak_dimensions: Array.isArray(path.evidenceSummaryJson?.weak_dimensions)
        ? (path.evidenceSummaryJson.weak_dimensions as string[])
        : path.focusDimensionsJson,
      recurring_mistakes: Array.isArray(path.evidenceSummaryJson?.recurring_mistakes)
        ? (path.evidenceSummaryJson.recurring_mistakes as string[])
        : []
    },
    model_manifest_version: path.modelManifestVersion,
    rubric_version: path.rubricVersion,
    prompt_version: path.promptVersion,
    progress: {
      total_modules: totalModules,
      passed_modules: passedModules,
      completed_modules: passedModules,
      total_attempts: attempts.length,
      progress_percent: totalModules > 0 ? Math.round((passedModules / totalModules) * 100) : 0
    },
    modules,
    created_at: path.createdAt.toISOString(),
    updated_at: path.updatedAt.toISOString()
  };
}

async function findActivePathWithAttempts(
  userId: string,
  options: { targetId?: string; pathId?: string } = {}
) {
  const conditions = [eq(learningPaths.userId, userId), eq(learningPaths.status, "active")];
  if (options.pathId) {
    conditions.push(eq(learningPaths.id, options.pathId));
  } else if (options.targetId) {
    conditions.push(eq(learningPaths.targetId, options.targetId));
  }

  const [activePath] = await db
    .select()
    .from(learningPaths)
    .where(and(...conditions))
    .orderBy(desc(learningPaths.createdAt))
    .limit(1);

  if (!activePath) {
    return { activePath: null, attempts: [] as ModuleAttemptRow[] };
  }

  const attempts = await db
    .select()
    .from(learningPathModuleAttempts)
    .where(
      and(
        eq(learningPathModuleAttempts.pathId, activePath.id),
        eq(learningPathModuleAttempts.userId, userId)
      )
    )
    .orderBy(desc(learningPathModuleAttempts.createdAt));

  return { activePath, attempts };
}

export async function getPersonalizedLearningPath(userId: string, targetId?: string) {
  const [eligibility, { activePath, attempts }] = await Promise.all([
    evaluateUserLearningPathEligibility(userId, undefined, targetId),
    findActivePathWithAttempts(userId, { targetId })
  ]);

  const formattedPath = activePath ? formatLearningPath(activePath, attempts) : null;

  return {
    status: formattedPath ? ("ready" as const) : eligibility.status,
    eligible: eligibility.eligible,
    eligibility: {
      min_evaluated_answers: eligibility.min_evaluated_answers,
      actual_evaluated_answers: eligibility.actual_evaluated_answers,
      completed_sessions: eligibility.completed_sessions,
      target_id: eligibility.target_id,
      latest_session_id: eligibility.latest_session_id,
      latest_report_id: eligibility.latest_report_id,
      target_role: eligibility.target_role,
      reason: eligibility.reason
    },
    path: formattedPath,
    stats: formattedPath
      ? {
          has_active_path: true,
          eligible_for_learning_path: eligibility.eligible,
          total_modules: formattedPath.progress.total_modules,
          passed_modules: formattedPath.progress.passed_modules,
          total_attempts: formattedPath.progress.total_attempts,
          progress_percent: formattedPath.progress.progress_percent
        }
      : {
          has_active_path: false,
          eligible_for_learning_path: eligibility.eligible,
          total_modules: 0,
          passed_modules: 0,
          total_attempts: 0,
          progress_percent: 0
        }
  };
}

export async function generatePersonalizedLearningPath(
  userId: string,
  input: GenerateLearningPathInput,
  context: { requestId: string; actorRole: string; idempotencyKey: string | null }
) {
  let explicitIdemHash: string | null = null;
  if (context.idempotencyKey) {
    const idem = await checkIdempotency({
      userId,
      scope: "learning.generate_path",
      idempotencyKey: context.idempotencyKey,
      payload: input
    });
    explicitIdemHash = idem.requestHash;
    if (idem.hit && idem.record.resourceId) {
      const [existing] = await db
        .select()
        .from(learningPaths)
        .where(and(eq(learningPaths.id, idem.record.resourceId), eq(learningPaths.userId, userId)))
        .limit(1);
      if (existing) {
        const attempts = await db
          .select()
          .from(learningPathModuleAttempts)
          .where(
            and(
              eq(learningPathModuleAttempts.pathId, existing.id),
              eq(learningPathModuleAttempts.userId, userId)
            )
          );
        return {
          status: 200 as const,
          data: {
            path: formatLearningPath(existing, attempts),
            idempotent_replay: true
          }
        };
      }
    }
  }

  const evidence = await evaluateUserLearningPathEligibility(
    userId,
    input.session_id,
    input.target_id
  );
  if (!evidence.eligible || !evidence.target_role || !evidence.target_id) {
    throw new AppError(
      "LEARNING_PATH_INSUFFICIENT_EVIDENCE",
      422,
      evidence.reason ??
        "Belum cukup bukti evaluasi wawancara untuk menyusun Personalized Learning Path.",
      {
        details: {
          status: "needs_interview_data",
          min_evaluated_answers: evidence.min_evaluated_answers,
          actual_evaluated_answers: evidence.actual_evaluated_answers,
          completed_sessions: evidence.completed_sessions
        }
      }
    );
  }
  const targetId = evidence.target_id;
  const effectiveMaxModules = Math.min(
    MAX_BASELINE_LEARNING_MODULES,
    input.max_modules,
    Math.max(1, evidence.weak_dimensions.length)
  );

  // Deterministic generation fingerprint tied to user, target, source report, evaluation set & policy version.
  const generationFingerprint = sha256Hex(
    JSON.stringify({
      user_id: userId,
      target_id: targetId,
      source_session_id: evidence.latest_session_id,
      source_report_id: evidence.latest_report_id,
      source_evaluation_ids: evidence.source_evaluation_ids,
      policy_version: LEARNING_PATH_POLICY_VERSION,
      max_modules: effectiveMaxModules,
      questions_per_module: input.questions_per_module
    })
  );

  // Page refresh / repeated request without new evaluation evidence returns existing active path instead of duplicating it.
  const { activePath: existingActive, attempts: existingActiveAttempts } =
    await findActivePathWithAttempts(userId, { targetId });
  if (
    existingActive &&
    existingActive.evidenceSummaryJson?.generation_fingerprint === generationFingerprint
  ) {
    if (context.idempotencyKey && explicitIdemHash) {
      await saveIdempotencyRecord({
        userId,
        scope: "learning.generate_path",
        idempotencyKey: context.idempotencyKey,
        requestHash: explicitIdemHash,
        resourceType: "learning_path",
        resourceId: existingActive.id,
        responseStatus: 200
      });
    }
    return {
      status: 200 as const,
      data: {
        path: formatLearningPath(existingActive, existingActiveAttempts),
        idempotent_replay: true
      }
    };
  }

  const lockKey = `${userId}:${targetId}`;
  if (activeLearningPathGenerations.has(lockKey)) {
    throw new AppError(
      "LEARNING_PATH_GENERATION_IN_PROGRESS",
      409,
      "Learning path generation is already in progress for this career target.",
      { retryable: true }
    );
  }

  activeLearningPathGenerations.add(lockKey);
  try {
    const aiExperienceLevel = mapBeExperienceLevelToAi(evidence.experience_level);
    const aiLanguage = mapBeLocaleToAiLanguage(evidence.locale);

    let aiResponse;
    try {
      aiResponse = await generateLearningPathWithAi(
        {
          request_id: context.requestId,
          user_id: userId,
          target_role: evidence.target_role,
          experience_level: aiExperienceLevel,
          language: aiLanguage,
          weak_dimensions: evidence.weak_dimensions,
          dimension_scores: evidence.dimension_scores,
          recurring_mistakes: evidence.recurring_mistakes,
          max_modules: effectiveMaxModules,
          questions_per_module: input.questions_per_module,
          include_test_types: ["multiple_choice", "error_spotting", "star_scenario"],
          redact_answer_keys: false
        },
        {
          requestId: context.requestId,
          idempotencyKey:
            context.idempotencyKey ?? `lp-${userId}-${targetId}-${generationFingerprint.slice(0, 16)}`
        }
      );
    } catch (error) {
      const aiErr =
        error instanceof AiServiceError
          ? error
          : new AiServiceError(
              "AI_SERVICE_UNREACHABLE",
              "AI learning path generation failed.",
              503,
              true
            );
      throw new AppError(aiErr.code, aiErr.statusCode ?? 503, aiErr.message, {
        retryable: aiErr.retryable
      });
    }

    const created = await db.transaction(async (tx) => {
      // Serialize concurrent active-path transitions per (user_id, target_id)
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`lp:${userId}:${targetId}`}))`);

      const [concurrentActive] = await tx
        .select()
        .from(learningPaths)
        .where(
          and(
            eq(learningPaths.userId, userId),
            eq(learningPaths.targetId, targetId),
            eq(learningPaths.status, "active")
          )
        )
        .limit(1);

      if (
        concurrentActive &&
        concurrentActive.evidenceSummaryJson?.generation_fingerprint === generationFingerprint
      ) {
        return { row: concurrentActive, replayed: true };
      }

      const now = new Date();
      await tx
        .update(learningPaths)
        .set({ status: "superseded", updatedAt: now })
        .where(
          and(
            eq(learningPaths.userId, userId),
            eq(learningPaths.targetId, targetId),
            eq(learningPaths.status, "active")
          )
        );

      const [inserted] = await tx
        .insert(learningPaths)
        .values({
          userId,
          targetId,
          sourceSessionId: evidence.latest_session_id,
          sourceReportId: evidence.latest_report_id,
          aiPathId: aiResponse.path_id,
          status: "active",
          targetRole: aiResponse.target_role,
          experienceLevel: aiResponse.experience_level,
          locale: evidence.locale,
          summary: aiResponse.summary,
          focusDimensionsJson: aiResponse.focus_dimensions,
          estimatedTotalMinutes: aiResponse.estimated_total_minutes,
          modulesSnapshotJson: aiResponse.modules,
          answerKeyToken: aiResponse.answer_key_token ?? null,
          evidenceSummaryJson: {
            policy_version: LEARNING_PATH_POLICY_VERSION,
            generation_fingerprint: generationFingerprint,
            source_evaluation_ids: evidence.source_evaluation_ids,
            actual_evaluated_answers: evidence.actual_evaluated_answers,
            completed_sessions: evidence.completed_sessions,
            dimension_scores: evidence.dimension_scores,
            weak_dimensions: evidence.weak_dimensions,
            recurring_mistakes: evidence.recurring_mistakes
          },
          source: aiResponse.source,
          modelManifestVersion: aiResponse.metadata.model_manifest_version ?? null,
          rubricVersion: aiResponse.metadata.rubric_version ?? null,
          promptVersion: aiResponse.metadata.prompt_version ?? null,
          idempotencyKey: context.idempotencyKey,
          createdAt: now,
          updatedAt: now
        })
        .returning();

      if (!inserted) throw new Error("Failed to persist personalized learning path.");

      if (context.idempotencyKey && explicitIdemHash) {
        await saveIdempotencyRecord(
          {
            userId,
            scope: "learning.generate_path",
            idempotencyKey: context.idempotencyKey,
            requestHash: explicitIdemHash,
            resourceType: "learning_path",
            resourceId: inserted.id,
            responseStatus: 201
          },
          tx
        );
      }

      await writeAuditLog(
        {
          actorUserId: userId,
          actorRole: context.actorRole,
          action: "learning.path_generated",
          entityType: "learning_path",
          entityId: inserted.id,
          metadata: {
            ai_path_id: inserted.aiPathId,
            module_count: aiResponse.modules.length,
            source_session_id: evidence.latest_session_id,
            policy_version: LEARNING_PATH_POLICY_VERSION
          },
          requestId: context.requestId
        },
        tx
      );
      await recordActivity(userId, tx);

      return { row: inserted, replayed: false };
    });

    return {
      status: created.replayed ? (200 as const) : (201 as const),
      data: {
        path: formatLearningPath(created.row, []),
        idempotent_replay: created.replayed
      }
    };
  } finally {
    activeLearningPathGenerations.delete(lockKey);
  }
}

export async function getLearningPathModuleDetail(
  userId: string,
  moduleId: string,
  options: { targetId?: string; pathId?: string } = {}
) {
  const { activePath, attempts } = await findActivePathWithAttempts(userId, options);
  if (!activePath) {
    throw new AppError(
      "LEARNING_PATH_NOT_FOUND",
      404,
      "Belum ada Personalized Learning Path aktif untuk pengguna ini."
    );
  }

  const sanitizedModules = sanitizePathModulesForClient(activePath.modulesSnapshotJson, attempts);
  const foundModule = sanitizedModules.find((m) => m.module_id === moduleId);
  if (!foundModule) {
    throw new AppError("LEARNING_MODULE_NOT_FOUND", 404, "Learning module was not found.");
  }

  const moduleAttempts = attempts
    .filter((a) => a.moduleId === moduleId)
    .sort((a, b) => b.attemptNumber - a.attemptNumber)
    .map((a) => ({
      id: a.id,
      attempt_number: a.attemptNumber,
      earned_points: a.earnedPoints,
      max_points: a.maxPoints,
      score_percentage: a.scorePercentage,
      passed: a.passed,
      result: sanitizeGradeResultForClient(a.resultJson),
      created_at: a.createdAt.toISOString()
    }));

  return {
    path_id: activePath.id,
    target_role: activePath.targetRole,
    locale: activePath.locale,
    module: foundModule,
    attempts: moduleAttempts
  };
}

export async function submitModuleTestAttempt(
  userId: string,
  moduleId: string,
  input: SubmitModuleAttemptInput,
  context: {
    requestId: string;
    actorRole: string;
    idempotencyKey: string | null;
    targetId?: string;
    pathId?: string;
  }
) {
  // Always validate ownership of the learning path BEFORE checking idempotency keys.
  const { activePath } = await findActivePathWithAttempts(userId, {
    targetId: context.targetId,
    pathId: context.pathId
  });
  if (!activePath) {
    throw new AppError(
      "LEARNING_PATH_NOT_FOUND",
      404,
      "Belum ada Personalized Learning Path aktif untuk pengguna ini."
    );
  }

  const targetModule = activePath.modulesSnapshotJson.find((m) => m.module_id === moduleId);
  if (!targetModule) {
    throw new AppError("LEARNING_MODULE_NOT_FOUND", 404, "Learning module was not found.");
  }

  const idemScope = `learning.module_attempt.${activePath.id}.${moduleId}`;
  let requestHash: string | null = null;
  if (context.idempotencyKey) {
    const idem = await checkIdempotency({
      userId,
      scope: idemScope,
      idempotencyKey: context.idempotencyKey,
      payload: input
    });
    requestHash = idem.requestHash;
    if (idem.hit && idem.record.resourceId) {
      const [existing] = await db
        .select()
        .from(learningPathModuleAttempts)
        .where(
          and(
            eq(learningPathModuleAttempts.id, idem.record.resourceId),
            eq(learningPathModuleAttempts.userId, userId)
          )
        )
        .limit(1);
      if (existing) {
        return {
          status: 200 as const,
          data: {
            attempt_id: existing.id,
            attempt_number: existing.attemptNumber,
            result: sanitizeGradeResultForClient(existing.resultJson),
            idempotent_replay: true
          }
        };
      }
    }
  }

  const inFlightKey = context.idempotencyKey
    ? `${userId}:idem:${context.idempotencyKey}`
    : `${userId}:${activePath.id}:${moduleId}:${context.requestId}`;
  if (context.idempotencyKey && activeModuleAttemptSubmissions.has(inFlightKey)) {
    throw new AppError(
      "SUBMISSION_IN_PROGRESS",
      409,
      "A submission with this Idempotency-Key is already in progress.",
      { retryable: true }
    );
  }

  activeModuleAttemptSubmissions.add(inFlightKey);
  try {
    const normalizedSubmissions: LearningPathSubmissionSnapshot[] = input.submissions.map((s) => ({
      item_id: s.item_id,
      selected_option_id: s.selected_option_id ?? null,
      answer_text: s.answer_text ?? null,
      time_spent_seconds: s.time_spent_seconds ?? null
    }));

    let gradeResult: AiLearningPathGradeResponse;
    try {
      gradeResult = await gradeLearningPathTestWithAi(
        {
          request_id: context.requestId,
          path_id: activePath.aiPathId,
          module_id: targetModule.module_id,
          pass_threshold_score: targetModule.pass_threshold_score,
          language: mapBeLocaleToAiLanguage(activePath.locale),
          answer_key_token: activePath.answerKeyToken,
          items: targetModule.test_items,
          submissions: normalizedSubmissions
        },
        {
          requestId: context.requestId,
          idempotencyKey:
            context.idempotencyKey ?? `grade-${activePath.id}-${moduleId}-${context.requestId}`
        }
      );
    } catch (error) {
      const aiErr =
        error instanceof AiServiceError
          ? error
          : new AiServiceError(
              "AI_SERVICE_UNREACHABLE",
              "AI learning path test grading failed.",
              503,
              true
            );
      throw new AppError(aiErr.code, aiErr.statusCode ?? 503, aiErr.message, {
        retryable: aiErr.retryable
      });
    }

    const saved = await db.transaction(async (tx) => {
      // Serialize concurrent attempts on the same (pathId, moduleId) to keep attempt_number deterministic
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${`lp-att:${activePath.id}:${moduleId}`}))`
      );

      if (context.idempotencyKey) {
        const recheck = await checkIdempotency(
          {
            userId,
            scope: idemScope,
            idempotencyKey: context.idempotencyKey,
            payload: input
          },
          tx
        );
        if (recheck.hit && recheck.record.resourceId) {
          const [existing] = await tx
            .select()
            .from(learningPathModuleAttempts)
            .where(
              and(
                eq(learningPathModuleAttempts.id, recheck.record.resourceId),
                eq(learningPathModuleAttempts.userId, userId)
              )
            )
            .limit(1);
          if (existing) {
            return { row: existing, replayed: true };
          }
        }
      }

      const existingAttempts = await tx
        .select({ attemptNumber: learningPathModuleAttempts.attemptNumber })
        .from(learningPathModuleAttempts)
        .where(
          and(
            eq(learningPathModuleAttempts.pathId, activePath.id),
            eq(learningPathModuleAttempts.moduleId, moduleId)
          )
        );

      const nextNumber =
        existingAttempts.reduce((max, row) => Math.max(max, row.attemptNumber), 0) + 1;

      const [inserted] = await tx
        .insert(learningPathModuleAttempts)
        .values({
          pathId: activePath.id,
          userId,
          moduleId,
          attemptNumber: nextNumber,
          submissionsJson: normalizedSubmissions,
          resultJson: gradeResult as unknown as Record<string, unknown>,
          earnedPoints: gradeResult.earned_points,
          maxPoints: gradeResult.max_points,
          scorePercentage: gradeResult.score_percentage,
          passed: gradeResult.passed,
          idempotencyKey: context.idempotencyKey
        })
        .returning();

      if (!inserted) throw new Error("Failed to persist module attempt.");

      if (context.idempotencyKey && requestHash) {
        await saveIdempotencyRecord(
          {
            userId,
            scope: idemScope,
            idempotencyKey: context.idempotencyKey,
            requestHash,
            resourceType: "learning_path_module_attempt",
            resourceId: inserted.id,
            responseStatus: 201
          },
          tx
        );
      }

      await writeAuditLog(
        {
          actorUserId: userId,
          actorRole: context.actorRole,
          action: "learning.module_attempt_graded",
          entityType: "learning_path_module_attempt",
          entityId: inserted.id,
          metadata: {
            path_id: activePath.id,
            module_id: moduleId,
            score_percentage: gradeResult.score_percentage,
            passed: gradeResult.passed
          },
          requestId: context.requestId
        },
        tx
      );
      await recordActivity(userId, tx);

      return { row: inserted, replayed: false };
    });

    return {
      status: saved.replayed ? (200 as const) : (201 as const),
      data: {
        attempt_id: saved.row.id,
        attempt_number: saved.row.attemptNumber,
        result: sanitizeGradeResultForClient(
          (saved.replayed ? saved.row.resultJson : gradeResult) as unknown as Record<string, unknown>
        ),
        idempotent_replay: saved.replayed
      }
    };
  } finally {
    activeModuleAttemptSubmissions.delete(inFlightKey);
  }
}

export async function getLearningHistory(userId: string) {
  const paths = await db
    .select()
    .from(learningPaths)
    .where(eq(learningPaths.userId, userId))
    .orderBy(desc(learningPaths.createdAt))
    .limit(20);

  const pathIds = paths.map((p) => p.id);
  const attempts =
    pathIds.length > 0
      ? await db
          .select()
          .from(learningPathModuleAttempts)
          .where(
            and(
              eq(learningPathModuleAttempts.userId, userId),
              inArray(learningPathModuleAttempts.pathId, pathIds)
            )
          )
          .orderBy(desc(learningPathModuleAttempts.createdAt))
          .limit(50)
      : [];

  const titleByPathModule = new Map<string, string>();
  for (const p of paths) {
    for (const m of p.modulesSnapshotJson) {
      titleByPathModule.set(`${p.id}:${m.module_id}`, m.title);
    }
  }

  return {
    paths: paths.map((p) => ({
      id: p.id,
      target_id: p.targetId,
      status: p.status,
      target_role: p.targetRole,
      experience_level: p.experienceLevel,
      locale: p.locale,
      summary: p.summary,
      focus_dimensions: p.focusDimensionsJson,
      module_count: p.modulesSnapshotJson.length,
      created_at: p.createdAt.toISOString()
    })),
    recent_attempts: attempts.map((a) => ({
      attempt_id: a.id,
      path_id: a.pathId,
      module_id: a.moduleId,
      module_title: titleByPathModule.get(`${a.pathId}:${a.moduleId}`) ?? a.moduleId,
      attempt_number: a.attemptNumber,
      score_percentage: a.scorePercentage,
      passed: a.passed,
      created_at: a.createdAt.toISOString()
    }))
  };
}

export async function getLearningOverview(userId: string) {
  const [eligibility, { activePath, attempts }] = await Promise.all([
    evaluateUserLearningPathEligibility(userId),
    findActivePathWithAttempts(userId)
  ]);

  if (!activePath) {
    return {
      stats: {
        has_active_path: false,
        eligible_for_learning_path: eligibility.eligible,
        total_modules: 0,
        passed_modules: 0,
        total_attempts: 0,
        progress_percent: 0
      },
      continue: null,
      recent_activity: []
    };
  }

  const sanitizedModules = sanitizePathModulesForClient(activePath.modulesSnapshotJson, attempts);
  const passedModules = sanitizedModules.filter((m) => m.status === "passed").length;
  const totalModules = sanitizedModules.length;
  const nextModule =
    sanitizedModules.find((m) => m.status !== "passed") ?? sanitizedModules[0] ?? null;

  const titleByModuleId = new Map(sanitizedModules.map((m) => [m.module_id, m.title]));

  return {
    stats: {
      has_active_path: true,
      eligible_for_learning_path: eligibility.eligible,
      total_modules: totalModules,
      passed_modules: passedModules,
      total_attempts: attempts.length,
      progress_percent: totalModules > 0 ? Math.round((passedModules / totalModules) * 100) : 0
    },
    continue: nextModule
      ? {
          path_id: activePath.id,
          module_id: nextModule.module_id,
          module_title: nextModule.title,
          target_dimension: nextModule.target_dimension,
          priority: nextModule.priority,
          status: nextModule.status
        }
      : null,
    recent_activity: attempts.slice(0, 5).map((a) => ({
      attempt_id: a.id,
      path_id: a.pathId,
      module_id: a.moduleId,
      module_title: titleByModuleId.get(a.moduleId) ?? a.moduleId,
      score_percentage: a.scorePercentage,
      passed: a.passed,
      created_at: a.createdAt.toISOString()
    }))
  };
}
