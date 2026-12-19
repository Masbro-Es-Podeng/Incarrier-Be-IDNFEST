import { Hono } from "hono";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import { env } from "../../config/env.js";
import { careerCatalog } from "../../db/schema/career.js";
import { modelManifests, rubricVersions } from "../../db/schema/governance.js";
import {
  interviewSessions,
  interviewTurnAttempts,
  interviewTurns,
  questionBank,
  turnEvaluations
} from "../../db/schema/interview.js";
import { personalizationSnapshots } from "../../db/schema/preparation.js";
import { sha256Hex } from "../../lib/crypto.js";
import { AppError } from "../../lib/errors.js";
import {
  getAuthUser,
  getIdempotencyKey,
  jsonData,
  parseJsonBody,
  parseUuidParam
} from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { rateLimit } from "../../middleware/rate-limit.js";
import { recordActivity } from "../../services/activity.js";
import {
  AiServiceError,
  evaluateEvidenceWithAi
} from "../../services/ai-service.client.js";
import { writeAuditLog } from "../../services/audit.js";
import {
  buildSafeFallbackEvaluation,
  scoreVerifiedEvidence,
  type RubricConfig
} from "../../services/deterministic-scorer.js";
import { verifyEvidenceExtraction } from "../../services/evidence-verifier.js";
import { checkIdempotency, saveIdempotencyRecord } from "../../services/idempotency.js";
import type { AppEnv } from "../../types/app.js";

const createSessionSchema = z
  .object({
    career_slug: z.string().trim().min(1).max(120).optional(),
    target_role: z.string().trim().min(1).max(160),
    experience_level: z.enum(["none", "beginner", "intermediate", "advanced"]).default("beginner"),
    locale: z.string().trim().min(2).max(20).default("id-ID"),
    modality: z.enum(["voice", "text"]).default("text"),
    total_questions: z.union([z.literal(3), z.literal(5)]).default(3)
  })
  .strict();

const createAttemptSchema = z
  .object({
    transcript_text: z.string().trim().min(1).max(10000),
    transcript_source: z.enum(["voice", "text"]),
    stt_confidence: z.number().min(0).max(1).nullable().optional()
  })
  .strict();

const editTranscriptSchema = z
  .object({
    transcript_text: z.string().trim().min(1).max(10000)
  })
  .strict();

const submitAttemptSchema = z
  .object({
    allow_fallback_on_ai_error: z.boolean().optional()
  })
  .strict();

async function getActiveRubric(): Promise<RubricConfig> {
  const eligibleStatuses = env.isProduction
    ? (["approved"] as const)
    : (["test_fixture", "approved", "pending_approval"] as const);
  const rows = await db
    .select()
    .from(rubricVersions)
    .where(inArray(rubricVersions.status, [...eligibleStatuses]));

  const preference = env.isProduction
    ? ["approved"]
    : ["test_fixture", "approved", "pending_approval"];
  rows.sort((a, b) => preference.indexOf(a.status) - preference.indexOf(b.status));
  const selected = rows.find((r) => r.scoringEnabled) ?? rows[0];

  if (!selected) {
    throw new AppError(
      "RUBRIC_UNAVAILABLE",
      503,
      "No rubric version is configured. Run database seed first."
    );
  }

  return {
    version: selected.version,
    weights: selected.weightsJson,
    scoringEnabled: selected.scoringEnabled,
    scoringRules: selected.scoringRulesJson as RubricConfig["scoringRules"]
  };
}

async function getActiveModelManifestVersion(): Promise<string> {
  const eligibleStatuses = env.isProduction
    ? (["approved"] as const)
    : (["test_fixture", "approved", "pending_approval"] as const);
  const rows = await db
    .select()
    .from(modelManifests)
    .where(
      and(
        eq(modelManifests.artifactType, "evidence_extraction"),
        inArray(modelManifests.approvalStatus, [...eligibleStatuses])
      )
    );
  const preference = env.isProduction
    ? ["approved"]
    : ["test_fixture", "approved", "pending_approval"];
  rows.sort((a, b) => preference.indexOf(a.approvalStatus) - preference.indexOf(b.approvalStatus));
  return rows[0]?.manifestVersion ?? "evidence-model-pending-v0";
}

function formatEvaluation(ev: typeof turnEvaluations.$inferSelect) {
  return {
    id: ev.id,
    attempt_id: ev.attemptId,
    turn_id: ev.turnId,
    evaluation_number: ev.evaluationNumber,
    status: ev.status,
    overall_score: ev.overallScore,
    dimension_results: ev.dimensionResultsJson,
    evidence_quotes: ev.evidenceQuotesJson,
    rejected_evidence_count: ev.rejectedEvidenceJson.length,
    missing_aspects: ev.missingAspectsJson,
    improvement_tips: ev.improvementTipsJson,
    improved_example: ev.improvedExample,
    feedback: ev.feedbackJson,
    sufficiency_reasons: ev.sufficiencyReasonsJson,
    evaluator_source: ev.evaluatorSource,
    rubric_version: ev.rubricVersion,
    model_manifest_version: ev.modelManifestVersion,
    prompt_version: ev.promptVersion,
    transcript_version: ev.transcriptVersion,
    created_at: ev.createdAt.toISOString()
  };
}

async function evaluateAttemptInternal(params: {
  attempt: typeof interviewTurnAttempts.$inferSelect;
  turn: typeof interviewTurns.$inferSelect;
  session: typeof interviewSessions.$inferSelect;
  userId: string;
  actorRole: string;
  requestId: string;
  idempotencyKey: string;
  allowFallback: boolean;
}) {
  const { attempt, turn, session, userId, actorRole, requestId, idempotencyKey, allowFallback } =
    params;

  const [rubricRow] = await db
    .select()
    .from(rubricVersions)
    .where(eq(rubricVersions.version, session.rubricVersion))
    .limit(1);

  const rubric: RubricConfig = rubricRow
    ? {
        version: rubricRow.version,
        weights: rubricRow.weightsJson,
        scoringEnabled: rubricRow.scoringEnabled,
        scoringRules: rubricRow.scoringRulesJson as RubricConfig["scoringRules"]
      }
    : await getActiveRubric();

  const modelManifestVersion =
    session.modelManifestVersion ?? (await getActiveModelManifestVersion());

  const now = new Date();
  await db
    .update(interviewTurnAttempts)
    .set({ status: "evaluating", submittedAt: attempt.submittedAt ?? now, updatedAt: now })
    .where(eq(interviewTurnAttempts.id, attempt.id));

  await db
    .update(interviewTurns)
    .set({ status: "evaluating", updatedAt: now })
    .where(eq(interviewTurns.id, turn.id));

  let scoringResult;
  let verifiedQuotes: typeof turnEvaluations.$inferInsert["evidenceQuotesJson"] = [];
  let rejectedEvidence: Array<Record<string, unknown>> = [];
  let extractionJson: Record<string, unknown> | null = null;
  let extractionStatus: string | null = null;
  let promptVersion: string | null = null;
  let resolvedModelVersion = modelManifestVersion;

  try {
    const extraction = await evaluateEvidenceWithAi(
      {
        request_id: requestId,
        session_id: session.id,
        turn_id: turn.id,
        attempt_id: attempt.id,
        target_role: session.targetRole,
        question: turn.questionText,
        locale: session.locale,
        transcript: attempt.transcriptText,
        transcript_version: attempt.transcriptVersion,
        question_version: turn.questionVersion,
        rubric_version: rubric.version,
        model_manifest_version: modelManifestVersion,
        dimensions: ["situation", "task", "action", "result", "relevance", "clarity"]
      },
      { requestId, idempotencyKey }
    );

    const verification = verifyEvidenceExtraction(attempt.transcriptText, extraction);
    scoringResult = scoreVerifiedEvidence({
      transcript: attempt.transcriptText,
      verification,
      extraction,
      rubric
    });
    verifiedQuotes = verification.verifiedQuotes;
    rejectedEvidence = verification.rejectedEvidence;
    extractionJson = extraction as unknown as Record<string, unknown>;
    extractionStatus = extraction.extraction_status;
    promptVersion = extraction.prompt_version ?? null;
    resolvedModelVersion = extraction.model_manifest_version;
  } catch (error) {
    const aiErr =
      error instanceof AiServiceError
        ? error
        : new AiServiceError("AI_SERVICE_UNREACHABLE", "AI evaluation failed.", 503, true);

    if (!allowFallback) {
      await db
        .update(interviewTurnAttempts)
        .set({
          status: "evaluation_failed",
          lastErrorCode: aiErr.code,
          updatedAt: new Date()
        })
        .where(eq(interviewTurnAttempts.id, attempt.id));

      throw new AppError(aiErr.code, aiErr.statusCode ?? 503, aiErr.message, {
        retryable: aiErr.retryable
      });
    }

    scoringResult = buildSafeFallbackEvaluation({
      rubric,
      errorCode: aiErr.code
    });
    extractionStatus = `FALLBACK_${aiErr.code}`;
  }

  const savedEvaluation = await db.transaction(async (tx) => {
    const existingEvals = await tx
      .select({ evaluationNumber: turnEvaluations.evaluationNumber })
      .from(turnEvaluations)
      .where(eq(turnEvaluations.attemptId, attempt.id));

    const nextEvalNumber =
      existingEvals.reduce((max, row) => Math.max(max, row.evaluationNumber), 0) + 1;

    const [createdEval] = await tx
      .insert(turnEvaluations)
      .values({
        attemptId: attempt.id,
        turnId: turn.id,
        sessionId: session.id,
        userId,
        evaluationNumber: nextEvalNumber,
        status: scoringResult.status,
        overallScore: scoringResult.overall_score,
        dimensionResultsJson: scoringResult.dimension_results,
        evidenceQuotesJson: verifiedQuotes,
        rejectedEvidenceJson: rejectedEvidence,
        missingAspectsJson: scoringResult.missing_aspects,
        improvementTipsJson: scoringResult.improvement_tips,
        improvedExample: scoringResult.improved_example,
        feedbackJson: scoringResult.feedback,
        sufficiencyReasonsJson: scoringResult.sufficiency_reasons,
        extractionJson,
        evaluatorSource: scoringResult.evaluator_source,
        extractionStatus,
        rubricVersion: rubric.version,
        modelManifestVersion: resolvedModelVersion,
        promptVersion,
        transcriptVersion: attempt.transcriptVersion,
        transcriptHash: attempt.transcriptHash,
        aiRequestId: requestId
      })
      .returning();
    if (!createdEval) throw new Error("Failed to save turn evaluation.");

    const evaluatedAt = new Date();
    await tx
      .update(interviewTurnAttempts)
      .set({
        status: "evaluated",
        lastErrorCode: null,
        evaluatedAt,
        updatedAt: evaluatedAt
      })
      .where(eq(interviewTurnAttempts.id, attempt.id));

    await tx
      .update(interviewTurns)
      .set({
        status: "evaluated",
        completedAt: turn.completedAt ?? evaluatedAt,
        updatedAt: evaluatedAt
      })
      .where(eq(interviewTurns.id, turn.id));

    const allTurns = await tx
      .select({ status: interviewTurns.status })
      .from(interviewTurns)
      .where(eq(interviewTurns.sessionId, session.id));

    const allEvaluated = allTurns.length > 0 && allTurns.every((t) => t.status === "evaluated");
    await tx
      .update(interviewSessions)
      .set({
        status: allEvaluated ? "completed" : "in_progress",
        startedAt: session.startedAt ?? evaluatedAt,
        completedAt: allEvaluated ? (session.completedAt ?? evaluatedAt) : null,
        lastActivityAt: evaluatedAt,
        updatedAt: evaluatedAt
      })
      .where(eq(interviewSessions.id, session.id));

    await writeAuditLog(
      {
        actorUserId: userId,
        actorRole,
        action: "interview.attempt_evaluated",
        entityType: "turn_evaluation",
        entityId: createdEval.id,
        metadata: {
          session_id: session.id,
          turn_id: turn.id,
          attempt_id: attempt.id,
          status: createdEval.status,
          evaluator_source: createdEval.evaluatorSource
        },
        requestId
      },
      tx
    );
    await recordActivity(userId, tx);

    return createdEval;
  });

  return savedEvaluation;
}

export const interviewRoutes = new Hono<AppEnv>();
interviewRoutes.use("*", requireAuth);

const evalRateLimit = rateLimit({
  bucket: "evaluation",
  limit: env.EVALUATION_RATE_LIMIT_MAX,
  windowMs: env.RATE_LIMIT_WINDOW_MS
});

interviewRoutes.get("/sessions", async (c) => {
  const user = getAuthUser(c);
  const rows = await db
    .select()
    .from(interviewSessions)
    .where(eq(interviewSessions.userId, user.id))
    .orderBy(desc(interviewSessions.createdAt));

  return jsonData(c, {
    sessions: rows.map((s) => ({
      id: s.id,
      career_slug: s.careerSlug,
      target_role: s.targetRole,
      experience_level: s.experienceLevel,
      locale: s.locale,
      modality: s.modality,
      total_questions: s.totalQuestions,
      rubric_version: s.rubricVersion,
      model_manifest_version: s.modelManifestVersion,
      status: s.status,
      created_at: s.createdAt.toISOString(),
      completed_at: s.completedAt?.toISOString() ?? null
    }))
  });
});

interviewRoutes.post("/sessions", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, createSessionSchema);
  const idempotencyKey = getIdempotencyKey(c, false);

  if (idempotencyKey) {
    const check = await checkIdempotency({
      userId: user.id,
      scope: "interview.create_session",
      idempotencyKey,
      payload: body
    });
    if (check.hit && check.record.resourceId) {
      const [existingSession] = await db
        .select()
        .from(interviewSessions)
        .where(
          and(
            eq(interviewSessions.id, check.record.resourceId),
            eq(interviewSessions.userId, user.id)
          )
        )
        .limit(1);
      if (existingSession) {
        const turns = await db
          .select()
          .from(interviewTurns)
          .where(eq(interviewTurns.sessionId, existingSession.id))
          .orderBy(asc(interviewTurns.turnOrder));
        return jsonData(c, {
          session: {
            id: existingSession.id,
            career_slug: existingSession.careerSlug,
            target_role: existingSession.targetRole,
            experience_level: existingSession.experienceLevel,
            locale: existingSession.locale,
            modality: existingSession.modality,
            total_questions: existingSession.totalQuestions,
            rubric_version: existingSession.rubricVersion,
            model_manifest_version: existingSession.modelManifestVersion,
            status: existingSession.status,
            created_at: existingSession.createdAt.toISOString()
          },
          turns: turns.map((t) => ({
            id: t.id,
            turn_order: t.turnOrder,
            question_id: t.questionId,
            question_version: t.questionVersion,
            question_text: t.questionText,
            probes: t.probesJson,
            competency_tags: t.competencyTagsJson,
            question_type: t.questionType,
            level: t.level,
            status: t.status
          })),
          idempotent_replay: true
        });
      }
    }
  }

  let careerRow: typeof careerCatalog.$inferSelect | undefined;
  if (body.career_slug) {
    const [found] = await db
      .select()
      .from(careerCatalog)
      .where(eq(careerCatalog.slug, body.career_slug))
      .limit(1);
    careerRow = found;
  }

  const careerSlug = careerRow?.slug ?? body.career_slug ?? "general";

  // Curated question selection (NO LLM-generated free questions in P0)
  const publishedQuestions = await db
    .select()
    .from(questionBank)
    .where(
      and(
        eq(questionBank.locale, body.locale),
        eq(questionBank.lifecycleStatus, "published")
      )
    )
    .orderBy(asc(questionBank.questionCode));

  const roleQuestions = publishedQuestions.filter((q) => q.careerSlug === careerSlug);
  const generalQuestions = publishedQuestions.filter((q) => q.careerSlug === null);
  const selectedQuestions = [...roleQuestions, ...generalQuestions].slice(
    0,
    body.total_questions
  );

  if (selectedQuestions.length < body.total_questions) {
    throw new AppError(
      "INSUFFICIENT_QUESTION_BANK",
      503,
      `Not enough curated published questions (${selectedQuestions.length}/${body.total_questions}) for locale '${body.locale}'.`
    );
  }

  const [rubric, modelManifestVersion, latestSnapshotRows] = await Promise.all([
    getActiveRubric(),
    getActiveModelManifestVersion(),
    db
      .select()
      .from(personalizationSnapshots)
      .where(eq(personalizationSnapshots.userId, user.id))
      .orderBy(desc(personalizationSnapshots.createdAt))
      .limit(1)
  ]);

  const created = await db.transaction(async (tx) => {
    const now = new Date();
    const [session] = await tx
      .insert(interviewSessions)
      .values({
        userId: user.id,
        careerId: careerRow?.id ?? null,
        careerSlug,
        targetRole: body.target_role,
        experienceLevel: body.experience_level,
        locale: body.locale,
        modality: body.modality,
        totalQuestions: body.total_questions,
        rubricVersion: rubric.version,
        modelManifestVersion,
        personalizationSnapshotJson: latestSnapshotRows[0]?.contextJson ?? {},
        status: "in_progress",
        idempotencyKey,
        startedAt: now,
        lastActivityAt: now
      })
      .returning();
    if (!session) throw new Error("Failed to create interview session.");

    const turns = [];
    for (let i = 0; i < selectedQuestions.length; i += 1) {
      const q = selectedQuestions[i];
      if (!q) continue;
      const [turn] = await tx
        .insert(interviewTurns)
        .values({
          sessionId: session.id,
          turnOrder: i + 1,
          questionId: q.id,
          questionVersion: `${q.questionCode}-v${q.version}`,
          questionText: q.questionText,
          probesJson: q.probesJson,
          competencyTagsJson: q.competencyTagsJson,
          questionType: q.questionType,
          level: q.level,
          status: "pending"
        })
        .returning();
      if (turn) turns.push(turn);
    }

    if (idempotencyKey) {
      const check = await checkIdempotency(
        {
          userId: user.id,
          scope: "interview.create_session",
          idempotencyKey,
          payload: body
        },
        tx
      );
      await saveIdempotencyRecord(
        {
          userId: user.id,
          scope: "interview.create_session",
          idempotencyKey,
          requestHash: check.requestHash,
          resourceType: "interview_session",
          resourceId: session.id,
          responseStatus: 201
        },
        tx
      );
    }

    await writeAuditLog(
      {
        actorUserId: user.id,
        actorRole: user.role,
        action: "interview.session_created",
        entityType: "interview_session",
        entityId: session.id,
        metadata: {
          career_slug: careerSlug,
          modality: body.modality,
          total_questions: body.total_questions,
          rubric_version: rubric.version
        },
        requestId: c.get("requestId")
      },
      tx
    );
    await recordActivity(user.id, tx);

    return { session, turns };
  });

  return jsonData(
    c,
    {
      session: {
        id: created.session.id,
        career_slug: created.session.careerSlug,
        target_role: created.session.targetRole,
        experience_level: created.session.experienceLevel,
        locale: created.session.locale,
        modality: created.session.modality,
        total_questions: created.session.totalQuestions,
        rubric_version: created.session.rubricVersion,
        model_manifest_version: created.session.modelManifestVersion,
        status: created.session.status,
        created_at: created.session.createdAt.toISOString()
      },
      turns: created.turns.map((t) => ({
        id: t.id,
        turn_order: t.turnOrder,
        question_id: t.questionId,
        question_version: t.questionVersion,
        question_text: t.questionText,
        probes: t.probesJson,
        competency_tags: t.competencyTagsJson,
        question_type: t.questionType,
        level: t.level,
        status: t.status
      })),
      voice_contract: {
        auto_open_mic: false,
        store_raw_audio: false,
        text_fallback_supported: true
      }
    },
    201
  );
});

interviewRoutes.get("/sessions/:id", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");

  const [session] = await db
    .select()
    .from(interviewSessions)
    .where(and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, user.id)))
    .limit(1);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  const [turns, attempts, evaluations] = await Promise.all([
    db
      .select()
      .from(interviewTurns)
      .where(eq(interviewTurns.sessionId, session.id))
      .orderBy(asc(interviewTurns.turnOrder)),
    db
      .select()
      .from(interviewTurnAttempts)
      .where(
        and(
          eq(interviewTurnAttempts.sessionId, session.id),
          eq(interviewTurnAttempts.userId, user.id)
        )
      )
      .orderBy(asc(interviewTurnAttempts.attemptNumber)),
    db
      .select()
      .from(turnEvaluations)
      .where(
        and(eq(turnEvaluations.sessionId, session.id), eq(turnEvaluations.userId, user.id))
      )
      .orderBy(asc(turnEvaluations.evaluationNumber))
  ]);

  const evalsByAttempt = new Map<string, typeof evaluations>();
  for (const ev of evaluations) {
    const list = evalsByAttempt.get(ev.attemptId) ?? [];
    list.push(ev);
    evalsByAttempt.set(ev.attemptId, list);
  }

  const attemptsByTurn = new Map<string, typeof attempts>();
  for (const att of attempts) {
    const list = attemptsByTurn.get(att.turnId) ?? [];
    list.push(att);
    attemptsByTurn.set(att.turnId, list);
  }

  return jsonData(c, {
    session: {
      id: session.id,
      career_slug: session.careerSlug,
      target_role: session.targetRole,
      experience_level: session.experienceLevel,
      locale: session.locale,
      modality: session.modality,
      total_questions: session.totalQuestions,
      rubric_version: session.rubricVersion,
      model_manifest_version: session.modelManifestVersion,
      status: session.status,
      started_at: session.startedAt?.toISOString() ?? null,
      paused_at: session.pausedAt?.toISOString() ?? null,
      completed_at: session.completedAt?.toISOString() ?? null,
      created_at: session.createdAt.toISOString()
    },
    turns: turns.map((t) => ({
      id: t.id,
      turn_order: t.turnOrder,
      question_id: t.questionId,
      question_version: t.questionVersion,
      question_text: t.questionText,
      probes: t.probesJson,
      competency_tags: t.competencyTagsJson,
      question_type: t.questionType,
      level: t.level,
      status: t.status,
      attempts: (attemptsByTurn.get(t.id) ?? []).map((a) => ({
        id: a.id,
        attempt_number: a.attemptNumber,
        status: a.status,
        transcript_text: a.transcriptText,
        transcript_version: a.transcriptVersion,
        transcript_source: a.transcriptSource,
        transcript_edited: a.transcriptEdited,
        stt_confidence: a.sttConfidence,
        submitted_at: a.submittedAt?.toISOString() ?? null,
        evaluated_at: a.evaluatedAt?.toISOString() ?? null,
        evaluations: (evalsByAttempt.get(a.id) ?? []).map(formatEvaluation)
      }))
    })),
    voice_contract: {
      auto_open_mic: false,
      store_raw_audio: false
    }
  });
});

interviewRoutes.post("/sessions/:id/pause", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");

  const [session] = await db
    .select()
    .from(interviewSessions)
    .where(and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, user.id)))
    .limit(1);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }
  if (session.status === "completed") {
    throw new AppError("SESSION_ALREADY_COMPLETED", 409, "Completed sessions cannot be paused.");
  }

  const now = new Date();
  const [updated] = await db
    .update(interviewSessions)
    .set({ status: "paused", pausedAt: now, lastActivityAt: now, updatedAt: now })
    .where(eq(interviewSessions.id, session.id))
    .returning();

  return jsonData(c, {
    id: updated?.id ?? session.id,
    status: updated?.status ?? "paused",
    paused_at: updated?.pausedAt?.toISOString() ?? now.toISOString(),
    mic_should_be_off: true
  });
});

interviewRoutes.post("/sessions/:id/resume", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");

  const [session] = await db
    .select()
    .from(interviewSessions)
    .where(and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, user.id)))
    .limit(1);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }
  if (session.status === "completed") {
    throw new AppError("SESSION_ALREADY_COMPLETED", 409, "Completed sessions cannot be resumed.");
  }

  const now = new Date();
  const [updated] = await db
    .update(interviewSessions)
    .set({ status: "in_progress", pausedAt: null, lastActivityAt: now, updatedAt: now })
    .where(eq(interviewSessions.id, session.id))
    .returning();

  return jsonData(c, {
    id: updated?.id ?? session.id,
    status: updated?.status ?? "in_progress",
    auto_open_mic: false
  });
});

interviewRoutes.post("/sessions/:id/turns/:turnId/attempts", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const turnId = parseUuidParam(c.req.param("turnId"), "turnId");
  const body = await parseJsonBody(c, createAttemptSchema);

  const [session] = await db
    .select()
    .from(interviewSessions)
    .where(and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, user.id)))
    .limit(1);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  const [turn] = await db
    .select()
    .from(interviewTurns)
    .where(and(eq(interviewTurns.id, turnId), eq(interviewTurns.sessionId, session.id)))
    .limit(1);
  if (!turn) {
    throw new AppError("TURN_NOT_FOUND", 404, "Interview turn was not found.");
  }

  const created = await db.transaction(async (tx) => {
    const existing = await tx
      .select({ attemptNumber: interviewTurnAttempts.attemptNumber })
      .from(interviewTurnAttempts)
      .where(eq(interviewTurnAttempts.turnId, turn.id));

    const nextNumber = existing.reduce((max, row) => Math.max(max, row.attemptNumber), 0) + 1;
    const [attempt] = await tx
      .insert(interviewTurnAttempts)
      .values({
        turnId: turn.id,
        sessionId: session.id,
        userId: user.id,
        attemptNumber: nextNumber,
        status: "draft",
        transcriptText: body.transcript_text,
        transcriptOriginalText: body.transcript_text,
        transcriptVersion: 1,
        transcriptHash: sha256Hex(body.transcript_text),
        transcriptSource: body.transcript_source,
        transcriptEdited: false,
        sttConfidence: body.stt_confidence ?? null
      })
      .returning();
    if (!attempt) throw new Error("Failed to create interview attempt.");
    return attempt;
  });

  return jsonData(
    c,
    {
      id: created.id,
      turn_id: created.turnId,
      session_id: created.sessionId,
      attempt_number: created.attemptNumber,
      status: created.status,
      transcript_text: created.transcriptText,
      transcript_version: created.transcriptVersion,
      transcript_source: created.transcriptSource,
      transcript_edited: created.transcriptEdited,
      stt_confidence: created.sttConfidence,
      created_at: created.createdAt.toISOString()
    },
    201
  );
});

interviewRoutes.patch("/attempts/:attemptId/transcript", async (c) => {
  const user = getAuthUser(c);
  const attemptId = parseUuidParam(c.req.param("attemptId"), "attemptId");
  const body = await parseJsonBody(c, editTranscriptSchema);

  const [attempt] = await db
    .select()
    .from(interviewTurnAttempts)
    .where(and(eq(interviewTurnAttempts.id, attemptId), eq(interviewTurnAttempts.userId, user.id)))
    .limit(1);
  if (!attempt) {
    throw new AppError("ATTEMPT_NOT_FOUND", 404, "Interview attempt was not found.");
  }
  if (attempt.status === "evaluated") {
    throw new AppError(
      "ATTEMPT_ALREADY_EVALUATED",
      409,
      "Evaluated attempts cannot be edited. Create a new attempt to retry this turn."
    );
  }

  const changed = body.transcript_text !== attempt.transcriptOriginalText;
  const now = new Date();
  const [updated] = await db
    .update(interviewTurnAttempts)
    .set({
      transcriptText: body.transcript_text,
      transcriptVersion: attempt.transcriptVersion + 1,
      transcriptHash: sha256Hex(body.transcript_text),
      transcriptEdited: attempt.transcriptEdited || changed,
      updatedAt: now
    })
    .where(eq(interviewTurnAttempts.id, attempt.id))
    .returning();

  return jsonData(c, {
    id: updated?.id ?? attempt.id,
    attempt_number: updated?.attemptNumber ?? attempt.attemptNumber,
    status: updated?.status ?? attempt.status,
    transcript_text: updated?.transcriptText ?? body.transcript_text,
    transcript_version: updated?.transcriptVersion ?? attempt.transcriptVersion + 1,
    transcript_source: updated?.transcriptSource ?? attempt.transcriptSource,
    transcript_edited: updated?.transcriptEdited ?? true,
    updated_at: updated?.updatedAt.toISOString() ?? now.toISOString()
  });
});

interviewRoutes.post("/attempts/:attemptId/submit", evalRateLimit, async (c) => {
  const user = getAuthUser(c);
  const attemptId = parseUuidParam(c.req.param("attemptId"), "attemptId");
  const idempotencyKey = getIdempotencyKey(c, true) as string;

  let body: z.infer<typeof submitAttemptSchema> = {};
  const contentType = c.req.header("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const raw = await c.req.text();
    if (raw.trim().length > 0) {
      const parsed = submitAttemptSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        throw new AppError("VALIDATION_ERROR", 400, "Invalid submit payload.");
      }
      body = parsed.data;
    }
  }

  const [attempt] = await db
    .select()
    .from(interviewTurnAttempts)
    .where(and(eq(interviewTurnAttempts.id, attemptId), eq(interviewTurnAttempts.userId, user.id)))
    .limit(1);
  if (!attempt) {
    throw new AppError("ATTEMPT_NOT_FOUND", 404, "Interview attempt was not found.");
  }

  const idempotencyPayload = {
    attempt_id: attempt.id,
    transcript_hash: attempt.transcriptHash,
    transcript_version: attempt.transcriptVersion
  };
  const idemCheck = await checkIdempotency({
    userId: user.id,
    scope: "interview.submit_attempt",
    idempotencyKey,
    payload: idempotencyPayload
  });

  if (idemCheck.hit && idemCheck.record.resourceId) {
    const [existingEval] = await db
      .select()
      .from(turnEvaluations)
      .where(
        and(
          eq(turnEvaluations.id, idemCheck.record.resourceId),
          eq(turnEvaluations.userId, user.id)
        )
      )
      .limit(1);
    if (existingEval) {
      return jsonData(c, {
        evaluation: formatEvaluation(existingEval),
        idempotent_replay: true
      });
    }
  }

  const [turnRows, sessionRows] = await Promise.all([
    db.select().from(interviewTurns).where(eq(interviewTurns.id, attempt.turnId)).limit(1),
    db
      .select()
      .from(interviewSessions)
      .where(and(eq(interviewSessions.id, attempt.sessionId), eq(interviewSessions.userId, user.id)))
      .limit(1)
  ]);

  const turn = turnRows[0];
  const session = sessionRows[0];
  if (!turn || !session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Associated session or turn was not found.");
  }

  const evaluation = await evaluateAttemptInternal({
    attempt,
    turn,
    session,
    userId: user.id,
    actorRole: user.role,
    requestId: c.get("requestId"),
    idempotencyKey,
    allowFallback: body.allow_fallback_on_ai_error ?? false
  });

  await saveIdempotencyRecord({
    userId: user.id,
    scope: "interview.submit_attempt",
    idempotencyKey,
    requestHash: idemCheck.requestHash,
    resourceType: "turn_evaluation",
    resourceId: evaluation.id,
    responseStatus: 201
  });

  return jsonData(
    c,
    {
      evaluation: formatEvaluation(evaluation),
      idempotent_replay: false
    },
    201
  );
});

interviewRoutes.post("/attempts/:attemptId/retry", evalRateLimit, async (c) => {
  const user = getAuthUser(c);
  const attemptId = parseUuidParam(c.req.param("attemptId"), "attemptId");
  const idempotencyKey = getIdempotencyKey(c, false) ?? `retry-${attemptId}-${Date.now()}`;

  const [attempt] = await db
    .select()
    .from(interviewTurnAttempts)
    .where(and(eq(interviewTurnAttempts.id, attemptId), eq(interviewTurnAttempts.userId, user.id)))
    .limit(1);
  if (!attempt) {
    throw new AppError("ATTEMPT_NOT_FOUND", 404, "Interview attempt was not found.");
  }

  const [turnRows, sessionRows] = await Promise.all([
    db.select().from(interviewTurns).where(eq(interviewTurns.id, attempt.turnId)).limit(1),
    db
      .select()
      .from(interviewSessions)
      .where(and(eq(interviewSessions.id, attempt.sessionId), eq(interviewSessions.userId, user.id)))
      .limit(1)
  ]);
  const turn = turnRows[0];
  const session = sessionRows[0];
  if (!turn || !session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Associated session or turn was not found.");
  }

  const evaluation = await evaluateAttemptInternal({
    attempt,
    turn,
    session,
    userId: user.id,
    actorRole: user.role,
    requestId: c.get("requestId"),
    idempotencyKey,
    allowFallback: false
  });

  return jsonData(
    c,
    {
      evaluation: formatEvaluation(evaluation),
      retried: true
    },
    201
  );
});

export default interviewRoutes;
