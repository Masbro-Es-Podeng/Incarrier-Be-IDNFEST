import { and, eq, ne } from "drizzle-orm";
import { env } from "../../config/env.js";
import { db, type DbClient } from "../../db/client.js";
import {
  interviewReports,
  interviewSessions,
  interviewTurnAttempts,
  interviewTurns,
  turnEvaluations,
  type DimensionResult
} from "../../db/schema/interview.js";
import { sha256Hex } from "../../lib/crypto.js";
import { AppError } from "../../lib/errors.js";
import { recordActivity } from "../../services/activity.js";
import {
  AiServiceError,
  evaluateEvidenceWithAi,
  generateNextQuestionWithAi,
  generateSessionReportWithAi,
  type AiConversationHistoryItem,
  type AiEvidenceExtractionResponse
} from "../../services/ai-service.client.js";
import { writeAuditLog } from "../../services/audit.js";
import {
  CANONICAL_DIMENSIONS,
  verifyEvidenceExtraction,
  type CanonicalDimension
} from "../../services/evidence-verifier.js";
import { checkIdempotency, saveIdempotencyRecord } from "../../services/idempotency.js";
import {
  findActiveModelManifestVersion,
  findActiveSessionForUser,
  findAttemptByIdForUser,
  findOptionalActiveRubricVersion,
  findReportBySessionForUser,
  findSessionByIdForUser,
  findTargetForUser,
  findTurnByIdForSession,
  findUserProfile,
  listAttemptsBySessionForUser,
  listEvaluationsByAttemptForUser,
  listEvaluationsBySessionForUser,
  listSessionsByUser,
  listTurnsBySession,
  lockSessionForUpdate,
  type AttemptRow,
  type EvaluationRow,
  type SessionRow,
  type TurnRow
} from "./repository.js";
import type { CreateAttemptInput, CreateSessionInput, CreateTurnInput } from "./schemas.js";

function resolveInterviewMode(s: SessionRow): "adaptive" | "legacy_batch" {
  return s.personalizationSnapshotJson?.interview_mode === "adaptive"
    ? "adaptive"
    : "legacy_batch";
}

const activeNextQuestionSessions = new Set<string>();
const activeReportGenerationSessions = new Set<string>();

export function formatSessionSummary(s: SessionRow) {
  return {
    id: s.id,
    interview_target_id: s.interviewTargetId,
    target_role: s.targetRole,
    company_name: s.companyName,
    job_description: s.jobDescription,
    experience_level: s.experienceLevel,
    locale: s.locale,
    interview_language: s.locale,
    interview_type: s.interviewType,
    additional_context: s.additionalContext,
    modality: s.modality,
    total_questions: s.totalQuestions,
    interview_mode: resolveInterviewMode(s),
    rubric_version: s.rubricVersion,
    model_manifest_version: s.modelManifestVersion,
    status: s.status,
    started_at: s.startedAt?.toISOString() ?? null,
    paused_at: s.pausedAt?.toISOString() ?? null,
    completed_at: s.completedAt?.toISOString() ?? null,
    cancelled_at: s.cancelledAt?.toISOString() ?? null,
    failed_at: s.failedAt?.toISOString() ?? null,
    failure_reason: s.failureReason,
    created_at: s.createdAt.toISOString(),
    updated_at: s.updatedAt.toISOString()
  };
}

export function formatTurn(t: TurnRow) {
  return {
    id: t.id,
    turn_order: t.turnOrder,
    speaker: t.speaker,
    is_follow_up: t.isFollowUp,
    parent_turn_id: t.parentTurnId,
    question_version: t.questionVersion,
    question_text: t.questionText,
    probes: t.probesJson,
    competency_tags: t.competencyTagsJson,
    question_type: t.questionType,
    level: t.level,
    integration_metadata: t.integrationMetadataJson,
    error_code: t.errorCode,
    status: t.status,
    created_at: t.createdAt.toISOString(),
    completed_at: t.completedAt?.toISOString() ?? null
  };
}

export function formatEvaluation(ev: EvaluationRow) {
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
    strengths: ev.strengthsJson,
    weaknesses: ev.weaknessesJson,
    improvement_tips: ev.improvementTipsJson,
    improved_example: ev.improvedExample,
    feedback: ev.feedbackJson,
    star_analysis: ev.starAnalysisJson,
    sufficiency_reasons: ev.sufficiencyReasonsJson,
    evaluator_source: ev.evaluatorSource,
    extraction_status: ev.extractionStatus,
    evaluation_version: ev.evaluationVersion,
    rubric_version: ev.rubricVersion,
    model_manifest_version: ev.modelManifestVersion,
    prompt_version: ev.promptVersion,
    transcript_version: ev.transcriptVersion,
    created_at: ev.createdAt.toISOString()
  };
}

export function formatAttempt(a: AttemptRow, evaluations: EvaluationRow[] = []) {
  return {
    id: a.id,
    turn_id: a.turnId,
    session_id: a.sessionId,
    attempt_number: a.attemptNumber,
    status: a.status,
    transcript_text: a.transcriptText,
    transcript_version: a.transcriptVersion,
    transcript_source: a.transcriptSource,
    transcript_edited: a.transcriptEdited,
    stt_confidence: a.sttConfidence,
    last_error_code: a.lastErrorCode,
    submitted_at: a.submittedAt?.toISOString() ?? null,
    evaluated_at: a.evaluatedAt?.toISOString() ?? null,
    created_at: a.createdAt.toISOString(),
    evaluations: evaluations.map(formatEvaluation)
  };
}

export function buildAiValidatedEvaluationRecord(params: {
  transcript: string;
  extraction: AiEvidenceExtractionResponse;
}): EvaluationPayload {
  const verification = verifyEvidenceExtraction(params.transcript, params.extraction);
  const dimensionResults = {} as Record<CanonicalDimension, DimensionResult>;

  for (const dim of CANONICAL_DIMENSIONS) {
    const bucket = verification.byDimension[dim];
    const aiDimScore =
      params.extraction.dimension_scores?.[dim] ??
      params.extraction.dimension_scores?.[dim.toLowerCase()] ??
      null;

    // Governance (T-09): dimensions without verified evidence are NOT forced to 0.
    const hasVerifiedEvidence = bucket.status === "EVIDENCE_FOUND" && bucket.quotes.length > 0;
    dimensionResults[dim] = {
      level: hasVerifiedEvidence && typeof aiDimScore === "number" ? aiDimScore : null,
      evidence_status: bucket.status,
      weight: 0,
      evidence_count: bucket.quotes.length,
      max_score: 100
    };
  }

  const sufficiencyReasons: string[] = [];
  if (params.extraction.extraction_status === "INSUFFICIENT_EVIDENCE") {
    sufficiencyReasons.push("AI_REPORTED_INSUFFICIENT_EVIDENCE");
  }
  if (verification.rejectedEvidence.length > 0) {
    sufficiencyReasons.push("UNVERIFIED_AI_QUOTES_REJECTED");
  }

  // Backend never fabricates a numeric score. Only store overall_score if provided by AI/ML AND evidence is sufficient.
  const aiOverallScore =
    typeof params.extraction.overall_score === "number" &&
    Number.isFinite(params.extraction.overall_score)
      ? params.extraction.overall_score
      : null;

  const isSufficient =
    params.extraction.extraction_status !== "INSUFFICIENT_EVIDENCE" &&
    verification.verifiedQuotes.length > 0 &&
    (aiOverallScore !== null ||
      (params.extraction.extraction_status === "COMPLETED" &&
        verification.rejectedEvidence.length === 0));

  return {
    status: (isSufficient ? "SUFFICIENT" : "INSUFFICIENT_EVIDENCE") as
      | "SUFFICIENT"
      | "INSUFFICIENT_EVIDENCE",
    overallScore: isSufficient ? aiOverallScore : null,
    dimensionResults,
    verifiedQuotes: verification.verifiedQuotes,
    rejectedEvidence: verification.rejectedEvidence,
    missingAspects: params.extraction.missing_aspects,
    strengths: params.extraction.strengths ?? [],
    weaknesses: params.extraction.weaknesses ?? [],
    improvementTips:
      params.extraction.improvement_tips && params.extraction.improvement_tips.length > 0
        ? params.extraction.improvement_tips
        : params.extraction.feedback_draft
          ? [params.extraction.feedback_draft]
          : [],
    improvedExample: params.extraction.improved_example ?? null,
    feedback: {
      summary: params.extraction.feedback_draft ?? null,
      evaluation_limits:
        "Evaluasi dihasilkan oleh layanan AI/ML eksternal dan diverifikasi integritas kutipannya oleh backend. Bukan keputusan seleksi HRD."
    },
    starAnalysis: params.extraction.star_analysis ?? null,
    sufficiencyReasons,
    evaluatorSource: "ai_service",
    extractionStatus: params.extraction.extraction_status,
    evaluationVersion: params.extraction.evaluation_version ?? null,
    promptVersion: params.extraction.prompt_version ?? null,
    modelManifestVersion: params.extraction.model_manifest_version,
    extractionJson: params.extraction as unknown as Record<string, unknown>
  };
}

type EvaluationPayload = {
  status: "SUFFICIENT" | "INSUFFICIENT_EVIDENCE";
  overallScore: number | null;
  dimensionResults: Record<CanonicalDimension, DimensionResult>;
  verifiedQuotes: typeof turnEvaluations.$inferInsert["evidenceQuotesJson"];
  rejectedEvidence: Array<Record<string, unknown>>;
  missingAspects: string[];
  strengths: string[];
  weaknesses: string[];
  improvementTips: string[];
  improvedExample: string | null;
  feedback: Record<string, unknown>;
  starAnalysis: Record<string, unknown> | null;
  sufficiencyReasons: string[];
  evaluatorSource: string;
  extractionStatus: string;
  evaluationVersion: string | null;
  promptVersion: string | null;
  modelManifestVersion: string | null;
  extractionJson: Record<string, unknown> | null;
};

export async function listSessions(
  userId: string,
  options: { status?: SessionRow["status"]; limit: number; offset: number }
) {
  const rows = await listSessionsByUser(userId, options);
  return {
    sessions: rows.map(formatSessionSummary),
    total: rows.length
  };
}

export async function getActiveSession(userId: string) {
  const session = await findActiveSessionForUser(userId);
  if (!session) {
    return { session: null, turns: [] };
  }
  const turns = await listTurnsBySession(session.id);
  return {
    session: formatSessionSummary(session),
    turns: turns.map(formatTurn)
  };
}

export async function createInterviewSession(
  userId: string,
  body: CreateSessionInput,
  context: { requestId: string; actorRole: string; idempotencyKey: string | null }
) {
  if (context.idempotencyKey) {
    const check = await checkIdempotency({
      userId,
      scope: "interview.create_session",
      idempotencyKey: context.idempotencyKey,
      payload: body
    });
    if (check.hit && check.record.resourceId) {
      const existingSession = await findSessionByIdForUser(userId, check.record.resourceId);
      if (existingSession) {
        const turns = await listTurnsBySession(existingSession.id);
        return {
          status: 200 as const,
          data: {
            session: formatSessionSummary(existingSession),
            turns: turns.map(formatTurn),
            idempotent_replay: true
          }
        };
      }
    }
  }

  let linkedTarget = null;
  if (body.interview_target_id) {
    linkedTarget = await findTargetForUser(userId, body.interview_target_id);
    if (!linkedTarget) {
      throw new AppError("TARGET_NOT_FOUND", 404, "Interview target was not found.");
    }
  }

  const targetRole = body.target_role ?? linkedTarget?.targetRole;
  if (!targetRole) {
    throw new AppError(
      "VALIDATION_ERROR",
      400,
      "Provide either target_role or a valid interview_target_id."
    );
  }

  const companyName =
    body.company_name !== undefined ? body.company_name : (linkedTarget?.companyName ?? null);
  const jobDescription =
    body.job_description !== undefined
      ? body.job_description
      : (linkedTarget?.jobDescription ?? null);
  const experienceLevel = body.experience_level ?? linkedTarget?.experienceLevel ?? "beginner";
  const locale =
    body.interview_language ?? body.locale ?? linkedTarget?.interviewLanguage ?? "id-ID";
  const interviewType = body.interview_type ?? linkedTarget?.interviewType ?? "general";
  const additionalContext =
    body.additional_context !== undefined
      ? body.additional_context
      : (linkedTarget?.additionalContext ?? null);

  const [rubricVersion, modelManifestVersion, userProfile] = await Promise.all([
    findOptionalActiveRubricVersion(env.isProduction),
    findActiveModelManifestVersion(env.isProduction),
    findUserProfile(userId)
  ]);

  // All new sessions are AI-only adaptive: do NOT generate batch questions or read question_bank.
  const questionGenerationStatus = "pending_adaptive" as const;
  const shouldStartImmediately = body.auto_start;
  const initialStatus: SessionRow["status"] = shouldStartImmediately ? "in_progress" : "created";

  const created = await db.transaction(async (tx) => {
    const now = new Date();
    const [session] = await tx
      .insert(interviewSessions)
      .values({
        userId,
        interviewTargetId: linkedTarget?.id ?? null,
        targetRole,
        companyName,
        jobDescription,
        interviewType,
        additionalContext,
        experienceLevel,
        locale,
        modality: body.modality,
        totalQuestions: body.total_questions,
        rubricVersion,
        modelManifestVersion,
        personalizationSnapshotJson: {
          interview_mode: "adaptive",
          question_source: "ai_adaptive",
          ...(userProfile
            ? {
                user_category: userProfile.userCategory,
                education_context: userProfile.educationContext,
                major: userProfile.major,
                highlighted_skills: userProfile.highlightedSkills
              }
            : {})
        },
        status: initialStatus,
        idempotencyKey: context.idempotencyKey,
        startedAt: shouldStartImmediately ? now : null,
        lastActivityAt: now
      })
      .returning();
    if (!session) throw new Error("Failed to create interview session.");

    if (context.idempotencyKey) {
      const check = await checkIdempotency(
        {
          userId,
          scope: "interview.create_session",
          idempotencyKey: context.idempotencyKey,
          payload: body
        },
        tx
      );
      await saveIdempotencyRecord(
        {
          userId,
          scope: "interview.create_session",
          idempotencyKey: context.idempotencyKey,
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
        actorUserId: userId,
        actorRole: context.actorRole,
        action: "interview.session_created",
        entityType: "interview_session",
        entityId: session.id,
        metadata: {
          target_role: targetRole,
          interview_type: interviewType,
          modality: body.modality,
          total_questions: body.total_questions,
          interview_mode: "adaptive",
          question_generation_status: questionGenerationStatus
        },
        requestId: context.requestId
      },
      tx
    );
    await recordActivity(userId, tx);

    return { session, turns: [] as TurnRow[] };
  });

  return {
    status: 201 as const,
    data: {
      session: formatSessionSummary(created.session),
      turns: [],
      interview_mode: "adaptive" as const,
      question_generation_status: questionGenerationStatus,
      voice_contract: {
        auto_open_mic: false,
        store_raw_audio: false,
        text_fallback_supported: true
      }
    }
  };
}

export async function getSessionDetail(userId: string, sessionId: string) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  const [turns, attempts, evaluations] = await Promise.all([
    listTurnsBySession(session.id),
    listAttemptsBySessionForUser(session.id, userId),
    listEvaluationsBySessionForUser(session.id, userId)
  ]);

  const evalsByAttempt = new Map<string, EvaluationRow[]>();
  for (const ev of evaluations) {
    const list = evalsByAttempt.get(ev.attemptId) ?? [];
    list.push(ev);
    evalsByAttempt.set(ev.attemptId, list);
  }

  const attemptsByTurn = new Map<string, AttemptRow[]>();
  for (const att of attempts) {
    const list = attemptsByTurn.get(att.turnId) ?? [];
    list.push(att);
    attemptsByTurn.set(att.turnId, list);
  }

  return {
    session: formatSessionSummary(session),
    turns: turns.map((t) => ({
      ...formatTurn(t),
      attempts: (attemptsByTurn.get(t.id) ?? []).map((a) =>
        formatAttempt(a, evalsByAttempt.get(a.id) ?? [])
      )
    })),
    voice_contract: {
      auto_open_mic: false,
      store_raw_audio: false
    }
  };
}

export async function startInterviewSession(
  userId: string,
  sessionId: string,
  _options: { requestId: string; actorRole: string }
) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }
  if (["completed", "cancelled", "failed"].includes(session.status)) {
    throw new AppError(
      "INVALID_SESSION_TRANSITION",
      409,
      `Cannot start a session in '${session.status}' status.`
    );
  }

  // Starting a session transitions status to in_progress; it does NOT generate batch questions.
  // Existing turns (for legacy batch sessions or resumed adaptive sessions) are preserved intact.
  const existingTurns = await listTurnsBySession(session.id);

  const now = new Date();
  const [updated] = await db
    .update(interviewSessions)
    .set({
      status: "in_progress",
      startedAt: session.startedAt ?? now,
      pausedAt: null,
      lastActivityAt: now,
      updatedAt: now
    })
    .where(and(eq(interviewSessions.id, session.id), eq(interviewSessions.userId, userId)))
    .returning();

  const resolved = updated ?? session;
  const interviewMode = resolveInterviewMode(resolved);

  return {
    session: formatSessionSummary(resolved),
    turns: existingTurns.map(formatTurn),
    interview_mode: interviewMode,
    question_generation_status:
      existingTurns.length > 0 ? ("populated" as const) : ("pending_adaptive" as const),
    auto_open_mic: false
  };
}

export async function generateNextAdaptiveQuestion(
  userId: string,
  sessionId: string,
  options: {
    idempotencyKey: string | null;
    requestId: string;
    actorRole: string;
  }
) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  const idemPayload = { session_id: session.id };
  let requestHash: string | null = null;
  if (options.idempotencyKey) {
    const idemCheck = await checkIdempotency({
      userId,
      scope: "interview.next_question",
      idempotencyKey: options.idempotencyKey,
      payload: idemPayload
    });
    requestHash = idemCheck.requestHash;
    if (idemCheck.hit && idemCheck.record.resourceId) {
      const existingTurn = await findTurnByIdForSession(session.id, idemCheck.record.resourceId);
      if (existingTurn) {
        const allTurns = await listTurnsBySession(session.id);
        return {
          status: 200 as const,
          data: {
            completed: false,
            reason: null,
            turn: formatTurn(existingTurn),
            question_count: allTurns.length,
            max_questions: session.totalQuestions,
            remaining_questions: Math.max(0, session.totalQuestions - allTurns.length),
            idempotent_replay: true
          }
        };
      }
    }
  }

  if (["completed", "cancelled", "failed"].includes(session.status)) {
    throw new AppError(
      "INVALID_SESSION_TRANSITION",
      409,
      `Cannot generate next question for a session in '${session.status}' status.`
    );
  }
  if (session.status === "created") {
    throw new AppError(
      "INVALID_SESSION_STATE",
      409,
      "Start the interview session before requesting the first question."
    );
  }
  if (session.status === "paused") {
    throw new AppError(
      "INVALID_SESSION_STATE",
      409,
      "Resume the interview session before requesting the next question."
    );
  }

  if (activeNextQuestionSessions.has(session.id)) {
    throw new AppError(
      "QUESTION_GENERATION_IN_PROGRESS",
      409,
      "Next question generation is already in progress for this session.",
      { retryable: true }
    );
  }

  activeNextQuestionSessions.add(session.id);
  try {
    const [existingTurns, attempts, evaluations, userProfile] = await Promise.all([
      listTurnsBySession(session.id),
      listAttemptsBySessionForUser(session.id, userId),
      listEvaluationsBySessionForUser(session.id, userId),
      findUserProfile(userId)
    ]);

    if (existingTurns.length >= session.totalQuestions) {
      return {
        status: 200 as const,
        data: {
          completed: true,
          reason: "MAX_QUESTIONS_REACHED" as const,
          turn: null,
          question_count: existingTurns.length,
          max_questions: session.totalQuestions,
          remaining_questions: 0,
          idempotent_replay: false
        }
      };
    }

    const attemptsByTurn = new Map<string, AttemptRow[]>();
    for (const att of attempts) {
      const list = attemptsByTurn.get(att.turnId) ?? [];
      list.push(att);
      attemptsByTurn.set(att.turnId, list);
    }

    const evalsByAttempt = new Map<string, EvaluationRow[]>();
    for (const ev of evaluations) {
      const list = evalsByAttempt.get(ev.attemptId) ?? [];
      list.push(ev);
      evalsByAttempt.set(ev.attemptId, list);
    }

    const lastTurn = existingTurns[existingTurns.length - 1] ?? null;
    if (lastTurn) {
      if (lastTurn.status === "evaluating") {
        throw new AppError(
          "EVALUATION_IN_PROGRESS",
          409,
          "Previous answer is still being evaluated. Wait until evaluation completes before requesting the next question.",
          { retryable: true }
        );
      }
      const lastTurnAttempts = attemptsByTurn.get(lastTurn.id) ?? [];
      const hasEvaluatedAttempt = lastTurnAttempts.some(
        (att) => att.status === "evaluated" && (evalsByAttempt.get(att.id) ?? []).length > 0
      );
      if (lastTurn.status !== "evaluated" || !hasEvaluatedAttempt) {
        throw new AppError(
          "PREVIOUS_TURN_NOT_EVALUATED",
          409,
          "Previous answer must be saved and evaluated before requesting the next question."
        );
      }
    }

    const conversationHistory: AiConversationHistoryItem[] = existingTurns.map((t) => {
      const turnAttempts = attemptsByTurn.get(t.id) ?? [];
      const evaluatedAttempts = turnAttempts.filter((a) => a.status === "evaluated");
      const chosenAttempt =
        evaluatedAttempts[evaluatedAttempts.length - 1] ??
        turnAttempts[turnAttempts.length - 1] ??
        null;
      const attEvals = chosenAttempt ? (evalsByAttempt.get(chosenAttempt.id) ?? []) : [];
      const latestEval = attEvals[attEvals.length - 1] ?? null;
      const rawSummary = latestEval?.feedbackJson?.summary;

      return {
        turn_id: t.id,
        turn_order: t.turnOrder,
        question_text: t.questionText,
        question_type: t.questionType,
        is_follow_up: t.isFollowUp,
        parent_turn_id: t.parentTurnId ?? null,
        transcript: chosenAttempt?.transcriptText ?? null,
        evaluation_status: latestEval?.status ?? null,
        evaluation_summary: typeof rawSummary === "string" ? rawSummary : null,
        overall_score: latestEval?.overallScore ?? null,
        missing_aspects: latestEval?.missingAspectsJson ?? [],
        relevant_evidence: (latestEval?.evidenceQuotesJson ?? []).slice(0, 6).map((q) => ({
          dimension: q.dimension,
          quote: q.quote,
          rationale: q.rationale ?? null
        }))
      };
    });

    const aiRequestId = options.requestId;
    const aiIdempotencyKey =
      options.idempotencyKey ?? `next-q-${session.id}-${existingTurns.length + 1}`;

    let aiRes;
    try {
      aiRes = await generateNextQuestionWithAi(
        {
          request_id: aiRequestId,
          session_id: session.id,
          locale: session.locale,
          max_questions: session.totalQuestions,
          current_question_count: existingTurns.length,
          interview_context: {
            target_role: session.targetRole,
            company_name: session.companyName ?? null,
            job_description: session.jobDescription ?? null,
            experience_level: session.experienceLevel,
            interview_type: session.interviewType,
            additional_context: session.additionalContext ?? null
          },
          candidate_profile: {
            education_context: userProfile?.educationContext ?? null,
            major: userProfile?.major ?? null,
            work_experience: userProfile?.workExperience ?? null,
            organization_experience: userProfile?.organizationExperience ?? null,
            project_experience: userProfile?.projectExperience ?? null,
            highlighted_skills: userProfile?.highlightedSkills ?? []
          },
          conversation_history: conversationHistory
        },
        {
          requestId: aiRequestId,
          idempotencyKey: aiIdempotencyKey
        }
      );
    } catch (error) {
      const aiErr =
        error instanceof AiServiceError
          ? error
          : new AiServiceError(
              "AI_SERVICE_UNREACHABLE",
              "AI next-question generation failed.",
              503,
              true
            );
      throw new AppError(aiErr.code, aiErr.statusCode ?? 503, aiErr.message, {
        retryable: aiErr.retryable
      });
    }

    const q = aiRes.question;
    const existingTurnIds = new Set(existingTurns.map((t) => t.id));
    if (existingTurns.length === 0 && q.is_follow_up) {
      throw new AppError(
        "AI_SERVICE_INVALID_RESPONSE",
        502,
        "First interview question cannot be marked as a follow-up."
      );
    }
    if (q.parent_turn_id && !existingTurnIds.has(q.parent_turn_id)) {
      throw new AppError(
        "AI_SERVICE_INVALID_RESPONSE",
        502,
        "AI returned a parent_turn_id that does not belong to this session."
      );
    }
    const resolvedParentTurnId = q.is_follow_up
      ? (q.parent_turn_id ?? lastTurn?.id ?? null)
      : null;

    const inserted = await db.transaction(async (tx) => {
      const lockedSession = await lockSessionForUpdate(userId, session.id, tx);
      if (!lockedSession) {
        throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
      }
      if (["completed", "cancelled", "failed"].includes(lockedSession.status)) {
        throw new AppError(
          "INVALID_SESSION_TRANSITION",
          409,
          `Cannot generate next question for a session in '${lockedSession.status}' status.`
        );
      }
      if (lockedSession.status !== "in_progress") {
        throw new AppError(
          "INVALID_SESSION_STATE",
          409,
          `Session must be in_progress to add the next question (current: '${lockedSession.status}').`
        );
      }

      const txTurns = await listTurnsBySession(session.id, tx);
      if (txTurns.length >= lockedSession.totalQuestions) {
        return { limitReached: true as const, turn: null, count: txTurns.length };
      }
      if (txTurns.length !== existingTurns.length) {
        throw new AppError(
          "QUESTION_GENERATION_IN_PROGRESS",
          409,
          "Another question was added concurrently. Refresh the session state.",
          { retryable: true }
        );
      }

      const nextTurnOrder = txTurns.reduce((max, t) => Math.max(max, t.turnOrder), 0) + 1;
      const [turn] = await tx
        .insert(interviewTurns)
        .values({
          sessionId: session.id,
          turnOrder: nextTurnOrder,
          questionVersion: q.question_version ?? `adaptive-turn-${nextTurnOrder}`,
          questionText: q.question_text,
          speaker: "interviewer",
          isFollowUp: q.is_follow_up,
          parentTurnId: resolvedParentTurnId,
          probesJson: q.probes,
          competencyTagsJson: q.competency_tags,
          questionType: q.question_type,
          level: q.level,
          integrationMetadataJson: {
            source: "ai_adaptive",
            prompt_version: aiRes.prompt_version ?? null,
            model_manifest_version: aiRes.model_manifest_version ?? null,
            ai_request_id: aiRes.request_id
          },
          status: "pending"
        })
        .returning();
      if (!turn) throw new Error("Failed to persist adaptive interview turn.");

      const now = new Date();
      await tx
        .update(interviewSessions)
        .set({
          lastActivityAt: now,
          updatedAt: now
        })
        .where(eq(interviewSessions.id, session.id));

      if (options.idempotencyKey && requestHash) {
        await saveIdempotencyRecord(
          {
            userId,
            scope: "interview.next_question",
            idempotencyKey: options.idempotencyKey,
            requestHash,
            resourceType: "interview_turn",
            resourceId: turn.id,
            responseStatus: 201
          },
          tx
        );
      }

      await writeAuditLog(
        {
          actorUserId: userId,
          actorRole: options.actorRole,
          action: "interview.adaptive_question_generated",
          entityType: "interview_turn",
          entityId: turn.id,
          metadata: {
            session_id: session.id,
            turn_order: turn.turnOrder,
            is_follow_up: turn.isFollowUp,
            parent_turn_id: turn.parentTurnId
          },
          requestId: options.requestId
        },
        tx
      );

      return { limitReached: false as const, turn, count: nextTurnOrder };
    });

    if (inserted.limitReached || !inserted.turn) {
      return {
        status: 200 as const,
        data: {
          completed: true,
          reason: "MAX_QUESTIONS_REACHED" as const,
          turn: null,
          question_count: inserted.count,
          max_questions: session.totalQuestions,
          remaining_questions: 0,
          idempotent_replay: false
        }
      };
    }

    return {
      status: 201 as const,
      data: {
        completed: false,
        reason: null,
        turn: formatTurn(inserted.turn),
        question_count: inserted.count,
        max_questions: session.totalQuestions,
        remaining_questions: Math.max(0, session.totalQuestions - inserted.count),
        idempotent_replay: false
      }
    };
  } finally {
    activeNextQuestionSessions.delete(session.id);
  }
}

export async function pauseInterviewSession(userId: string, sessionId: string) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }
  if (["completed", "cancelled", "failed"].includes(session.status)) {
    throw new AppError(
      "INVALID_SESSION_TRANSITION",
      409,
      `Sessions in '${session.status}' status cannot be paused.`
    );
  }

  const now = new Date();
  const [updated] = await db
    .update(interviewSessions)
    .set({ status: "paused", pausedAt: now, lastActivityAt: now, updatedAt: now })
    .where(eq(interviewSessions.id, session.id))
    .returning();

  return {
    id: updated?.id ?? session.id,
    status: updated?.status ?? "paused",
    paused_at: updated?.pausedAt?.toISOString() ?? now.toISOString(),
    mic_should_be_off: true
  };
}

export async function resumeInterviewSession(userId: string, sessionId: string) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }
  if (["completed", "cancelled", "failed"].includes(session.status)) {
    throw new AppError(
      "INVALID_SESSION_TRANSITION",
      409,
      `Sessions in '${session.status}' status cannot be resumed.`
    );
  }

  const now = new Date();
  const [updated] = await db
    .update(interviewSessions)
    .set({
      status: "in_progress",
      startedAt: session.startedAt ?? now,
      pausedAt: null,
      lastActivityAt: now,
      updatedAt: now
    })
    .where(eq(interviewSessions.id, session.id))
    .returning();

  return {
    id: updated?.id ?? session.id,
    status: updated?.status ?? "in_progress",
    auto_open_mic: false
  };
}

export async function completeInterviewSession(
  userId: string,
  sessionId: string,
  context: { requestId: string; actorRole: string; idempotencyKey?: string | null }
) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  let requestHash: string | null = null;
  if (context.idempotencyKey) {
    const idemCheck = await checkIdempotency({
      userId,
      scope: "interview.complete_session",
      idempotencyKey: context.idempotencyKey,
      payload: { session_id: session.id }
    });
    requestHash = idemCheck.requestHash;
    if (idemCheck.hit) {
      return {
        session: formatSessionSummary(session),
        already_completed: true,
        idempotent_replay: true
      };
    }
  }

  if (["cancelled", "failed"].includes(session.status)) {
    throw new AppError(
      "INVALID_SESSION_TRANSITION",
      409,
      `Sessions in '${session.status}' status cannot be completed.`
    );
  }
  if (session.status === "completed") {
    return {
      session: formatSessionSummary(session),
      already_completed: true,
      idempotent_replay: false
    };
  }

  const now = new Date();
  const result = await db.transaction(async (tx) => {
    const locked = await lockSessionForUpdate(userId, session.id, tx);
    if (!locked) {
      throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
    }
    if (["cancelled", "failed"].includes(locked.status)) {
      throw new AppError(
        "INVALID_SESSION_TRANSITION",
        409,
        `Sessions in '${locked.status}' status cannot be completed.`
      );
    }
    if (locked.status === "completed") {
      return { row: locked, alreadyCompleted: true };
    }

    const [row] = await tx
      .update(interviewSessions)
      .set({
        status: "completed",
        startedAt: locked.startedAt ?? now,
        pausedAt: null,
        completedAt: locked.completedAt ?? now,
        lastActivityAt: now,
        updatedAt: now
      })
      .where(eq(interviewSessions.id, locked.id))
      .returning();

    const existingReport = await findReportBySessionForUser(locked.id, userId, tx);
    if (!existingReport) {
      await tx
        .insert(interviewReports)
        .values({
          sessionId: locked.id,
          userId,
          targetRole: locked.targetRole,
          status: "pending",
          source: "session_completed_pending_ai"
        })
        .onConflictDoNothing();
    }

    if (context.idempotencyKey && requestHash) {
      await saveIdempotencyRecord(
        {
          userId,
          scope: "interview.complete_session",
          idempotencyKey: context.idempotencyKey,
          requestHash,
          resourceType: "interview_session",
          resourceId: locked.id,
          responseStatus: 200
        },
        tx
      );
    }

    await writeAuditLog(
      {
        actorUserId: userId,
        actorRole: context.actorRole,
        action: "interview.session_completed",
        entityType: "interview_session",
        entityId: locked.id,
        requestId: context.requestId
      },
      tx
    );

    return { row: row ?? locked, alreadyCompleted: false };
  });

  return {
    session: formatSessionSummary(result.row),
    already_completed: result.alreadyCompleted,
    idempotent_replay: false
  };
}

export async function cancelInterviewSession(
  userId: string,
  sessionId: string,
  context: { requestId: string; actorRole: string }
) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }
  if (session.status === "completed") {
    throw new AppError("SESSION_ALREADY_COMPLETED", 409, "Completed sessions cannot be cancelled.");
  }
  if (session.status === "cancelled") {
    return {
      id: session.id,
      status: session.status,
      cancelled_at: session.cancelledAt?.toISOString() ?? null,
      already_cancelled: true
    };
  }

  const now = new Date();
  const [updated] = await db
    .update(interviewSessions)
    .set({
      status: "cancelled",
      cancelledAt: now,
      pausedAt: null,
      lastActivityAt: now,
      updatedAt: now
    })
    .where(eq(interviewSessions.id, session.id))
    .returning();

  await writeAuditLog({
    actorUserId: userId,
    actorRole: context.actorRole,
    action: "interview.session_cancelled",
    entityType: "interview_session",
    entityId: session.id,
    requestId: context.requestId
  });

  return {
    id: updated?.id ?? session.id,
    status: updated?.status ?? "cancelled",
    cancelled_at: updated?.cancelledAt?.toISOString() ?? now.toISOString(),
    already_cancelled: false
  };
}

export async function addInterviewTurn(
  userId: string,
  sessionId: string,
  body: CreateTurnInput
) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }
  if (["completed", "cancelled", "failed"].includes(session.status)) {
    throw new AppError(
      "INVALID_SESSION_STATE",
      409,
      `Cannot add turns to a session in '${session.status}' status.`
    );
  }

  const turn = await db.transaction(async (tx) => {
    const existingTurns = await listTurnsBySession(session.id, tx);
    const nextOrder =
      body.turn_order ??
      existingTurns.reduce((max, t) => Math.max(max, t.turnOrder), 0) + 1;

    if (existingTurns.some((t) => t.turnOrder === nextOrder)) {
      throw new AppError(
        "DUPLICATE_TURN_ORDER",
        409,
        `Turn order ${nextOrder} already exists in this session.`
      );
    }

    const [inserted] = await tx
      .insert(interviewTurns)
      .values({
        sessionId: session.id,
        turnOrder: nextOrder,
        questionVersion: body.question_version ?? null,
        questionText: body.question_text,
        speaker: body.speaker,
        isFollowUp: body.is_follow_up,
        parentTurnId: body.parent_turn_id ?? null,
        probesJson: body.probes,
        competencyTagsJson: body.competency_tags,
        questionType: body.question_type,
        level: body.level,
        integrationMetadataJson: body.integration_metadata,
        status: "pending"
      })
      .returning();
    if (!inserted) throw new Error("Failed to create interview turn.");

    const now = new Date();
    await tx
      .update(interviewSessions)
      .set({
        status: session.status === "created" ? "in_progress" : session.status,
        startedAt: session.startedAt ?? now,
        lastActivityAt: now,
        updatedAt: now
      })
      .where(eq(interviewSessions.id, session.id));

    return inserted;
  });

  return formatTurn(turn);
}

export async function getConversationHistory(userId: string, sessionId: string) {
  const detail = await getSessionDetail(userId, sessionId);
  return {
    session_id: detail.session.id,
    status: detail.session.status,
    turns: detail.turns
  };
}

export async function createAttempt(
  userId: string,
  sessionId: string,
  turnId: string,
  body: CreateAttemptInput
) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }
  if (["completed", "cancelled", "failed"].includes(session.status)) {
    throw new AppError(
      "INVALID_SESSION_STATE",
      409,
      `Cannot submit answers to a session in '${session.status}' status.`
    );
  }

  const turn = await findTurnByIdForSession(session.id, turnId);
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
        userId,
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

  return formatAttempt(created);
}

export async function updateAttemptTranscript(
  userId: string,
  attemptId: string,
  transcriptText: string
) {
  const attempt = await findAttemptByIdForUser(attemptId, userId);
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
  if (attempt.status === "evaluating") {
    throw new AppError(
      "ATTEMPT_EVALUATING",
      409,
      "Cannot edit transcript while evaluation is in progress."
    );
  }

  const changed = transcriptText !== attempt.transcriptOriginalText;
  const now = new Date();
  const [updated] = await db
    .update(interviewTurnAttempts)
    .set({
      transcriptText,
      transcriptVersion: attempt.transcriptVersion + 1,
      transcriptHash: sha256Hex(transcriptText),
      transcriptEdited: attempt.transcriptEdited || changed,
      updatedAt: now
    })
    .where(eq(interviewTurnAttempts.id, attempt.id))
    .returning();

  return formatAttempt(updated ?? attempt);
}

async function evaluateAttemptInternal(params: {
  attempt: AttemptRow;
  turn: TurnRow;
  session: SessionRow;
  userId: string;
  actorRole: string;
  requestId: string;
  idempotencyKey: string;
  idempotencyPersistence?: {
    scope: string;
    idempotencyKey: string;
    requestHash: string;
  };
}) {
  const { attempt, turn, session, userId, actorRole, requestId, idempotencyKey } = params;

  const rubricVersion =
    session.rubricVersion ?? (await findOptionalActiveRubricVersion(env.isProduction));
  const modelManifestVersion =
    session.modelManifestVersion ?? (await findActiveModelManifestVersion(env.isProduction));

  const now = new Date();
  const [claimed] = await db
    .update(interviewTurnAttempts)
    .set({ status: "evaluating", submittedAt: attempt.submittedAt ?? now, updatedAt: now })
    .where(
      and(
        eq(interviewTurnAttempts.id, attempt.id),
        eq(interviewTurnAttempts.userId, userId),
        ne(interviewTurnAttempts.status, "evaluating")
      )
    )
    .returning({ id: interviewTurnAttempts.id });

  if (!claimed) {
    throw new AppError(
      "EVALUATION_IN_PROGRESS",
      409,
      "This attempt is currently being evaluated.",
      { retryable: true }
    );
  }

  await db
    .update(interviewTurns)
    .set({ status: "evaluating", errorCode: null, updatedAt: now })
    .where(eq(interviewTurns.id, turn.id));

  let evalPayload: EvaluationPayload;

  try {
    const extraction = await evaluateEvidenceWithAi(
      {
        request_id: requestId,
        session_id: session.id,
        turn_id: turn.id,
        attempt_id: attempt.id,
        target_role: session.targetRole,
        company_name: session.companyName,
        job_description: session.jobDescription,
        experience_level: session.experienceLevel,
        interview_type: session.interviewType,
        question: turn.questionText,
        locale: session.locale,
        transcript: attempt.transcriptText,
        transcript_version: attempt.transcriptVersion,
        question_version: turn.questionVersion ?? `turn-${turn.turnOrder}`,
        rubric_version: rubricVersion ?? "unapproved",
        model_manifest_version: modelManifestVersion ?? "unpinned",
        dimensions: ["situation", "task", "action", "result", "relevance", "clarity"]
      },
      { requestId, idempotencyKey }
    );

    evalPayload = buildAiValidatedEvaluationRecord({
      transcript: attempt.transcriptText,
      extraction
    });
  } catch (error) {
    const aiErr =
      error instanceof AiServiceError
        ? error
        : new AiServiceError("AI_SERVICE_UNREACHABLE", "AI evaluation failed.", 503, true);

    const failedAt = new Date();
    await db.transaction(async (tx) => {
      await tx
        .update(interviewTurnAttempts)
        .set({
          status: "evaluation_failed",
          lastErrorCode: aiErr.code,
          updatedAt: failedAt
        })
        .where(eq(interviewTurnAttempts.id, attempt.id));

      await tx
        .update(interviewTurns)
        .set({
          status: "pending",
          errorCode: aiErr.code,
          updatedAt: failedAt
        })
        .where(eq(interviewTurns.id, turn.id));
    });

    throw new AppError(aiErr.code, aiErr.statusCode ?? 503, aiErr.message, {
      retryable: aiErr.retryable
    });
  }

  return db.transaction(async (tx) => {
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
        status: evalPayload.status,
        overallScore: evalPayload.overallScore,
        dimensionResultsJson: evalPayload.dimensionResults,
        evidenceQuotesJson: evalPayload.verifiedQuotes,
        rejectedEvidenceJson: evalPayload.rejectedEvidence,
        missingAspectsJson: evalPayload.missingAspects,
        strengthsJson: evalPayload.strengths,
        weaknessesJson: evalPayload.weaknesses,
        improvementTipsJson: evalPayload.improvementTips,
        improvedExample: evalPayload.improvedExample,
        feedbackJson: evalPayload.feedback,
        starAnalysisJson: evalPayload.starAnalysis,
        sufficiencyReasonsJson: evalPayload.sufficiencyReasons,
        extractionJson: evalPayload.extractionJson,
        evaluatorSource: evalPayload.evaluatorSource,
        extractionStatus: evalPayload.extractionStatus,
        evaluationVersion: evalPayload.evaluationVersion,
        rubricVersion,
        modelManifestVersion: evalPayload.modelManifestVersion ?? modelManifestVersion,
        promptVersion: evalPayload.promptVersion,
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
        errorCode: null,
        completedAt: turn.completedAt ?? evaluatedAt,
        updatedAt: evaluatedAt
      })
      .where(eq(interviewTurns.id, turn.id));

    const allTurns = await tx
      .select({ status: interviewTurns.status })
      .from(interviewTurns)
      .where(eq(interviewTurns.sessionId, session.id));

    const isAdaptive = resolveInterviewMode(session) === "adaptive";
    const allEvaluated =
      !isAdaptive &&
      allTurns.length >= session.totalQuestions &&
      allTurns.every((t) => t.status === "evaluated");

    await tx
      .update(interviewSessions)
      .set({
        status: allEvaluated ? "completed" : "in_progress",
        startedAt: session.startedAt ?? evaluatedAt,
        completedAt: allEvaluated ? (session.completedAt ?? evaluatedAt) : session.completedAt,
        lastActivityAt: evaluatedAt,
        updatedAt: evaluatedAt
      })
      .where(eq(interviewSessions.id, session.id));

    if (params.idempotencyPersistence) {
      await saveIdempotencyRecord(
        {
          userId,
          scope: params.idempotencyPersistence.scope,
          idempotencyKey: params.idempotencyPersistence.idempotencyKey,
          requestHash: params.idempotencyPersistence.requestHash,
          resourceType: "turn_evaluation",
          resourceId: createdEval.id,
          responseStatus: 201
        },
        tx
      );
    }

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
}

export async function submitAttemptForEvaluation(
  userId: string,
  attemptId: string,
  options: {
    idempotencyKey: string;
    requestId: string;
    actorRole: string;
  }
) {
  const attempt = await findAttemptByIdForUser(attemptId, userId);
  if (!attempt) {
    throw new AppError("ATTEMPT_NOT_FOUND", 404, "Interview attempt was not found.");
  }

  const idempotencyPayload = {
    attempt_id: attempt.id,
    transcript_hash: attempt.transcriptHash,
    transcript_version: attempt.transcriptVersion
  };

  const idemCheck = await checkIdempotency({
    userId,
    scope: "interview.submit_attempt",
    idempotencyKey: options.idempotencyKey,
    payload: idempotencyPayload
  });

  if (idemCheck.hit && idemCheck.record.resourceId) {
    const [existingEval] = await db
      .select()
      .from(turnEvaluations)
      .where(
        and(
          eq(turnEvaluations.id, idemCheck.record.resourceId),
          eq(turnEvaluations.userId, userId)
        )
      )
      .limit(1);
    if (existingEval) {
      return {
        status: 200 as const,
        data: {
          evaluation: formatEvaluation(existingEval),
          idempotent_replay: true
        }
      };
    }
  }

  if (attempt.status === "evaluating") {
    throw new AppError(
      "EVALUATION_IN_PROGRESS",
      409,
      "This attempt is currently being evaluated."
    );
  }

  const session = await findSessionByIdForUser(userId, attempt.sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Associated interview session was not found.");
  }
  const turn = await findTurnByIdForSession(session.id, attempt.turnId);
  if (!turn) {
    throw new AppError("TURN_NOT_FOUND", 404, "Associated interview turn was not found.");
  }

  const evaluation = await evaluateAttemptInternal({
    attempt,
    turn,
    session,
    userId,
    actorRole: options.actorRole,
    requestId: options.requestId,
    idempotencyKey: options.idempotencyKey,
    idempotencyPersistence: {
      scope: "interview.submit_attempt",
      idempotencyKey: options.idempotencyKey,
      requestHash: idemCheck.requestHash
    }
  });

  return {
    status: 201 as const,
    data: {
      evaluation: formatEvaluation(evaluation),
      idempotent_replay: false
    }
  };
}

export async function retryAttemptEvaluation(
  userId: string,
  attemptId: string,
  options: {
    idempotencyKey: string | null;
    requestId: string;
    actorRole: string;
  }
) {
  const attempt = await findAttemptByIdForUser(attemptId, userId);
  if (!attempt) {
    throw new AppError("ATTEMPT_NOT_FOUND", 404, "Interview attempt was not found.");
  }
  if (attempt.status === "evaluating") {
    throw new AppError(
      "EVALUATION_IN_PROGRESS",
      409,
      "This attempt is currently being evaluated."
    );
  }

  const retryPayload = {
    attempt_id: attempt.id,
    transcript_hash: attempt.transcriptHash,
    transcript_version: attempt.transcriptVersion
  };

  let requestHash: string | null = null;
  if (options.idempotencyKey) {
    const idemCheck = await checkIdempotency({
      userId,
      scope: "interview.retry_attempt",
      idempotencyKey: options.idempotencyKey,
      payload: retryPayload
    });
    requestHash = idemCheck.requestHash;
    if (idemCheck.hit && idemCheck.record.resourceId) {
      const [existingEval] = await db
        .select()
        .from(turnEvaluations)
        .where(
          and(
            eq(turnEvaluations.id, idemCheck.record.resourceId),
            eq(turnEvaluations.userId, userId)
          )
        )
        .limit(1);
      if (existingEval) {
        return {
          status: 200 as const,
          data: {
            evaluation: formatEvaluation(existingEval),
            retried: false,
            idempotent_replay: true
          }
        };
      }
    }
  }

  const session = await findSessionByIdForUser(userId, attempt.sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Associated interview session was not found.");
  }
  const turn = await findTurnByIdForSession(session.id, attempt.turnId);
  if (!turn) {
    throw new AppError("TURN_NOT_FOUND", 404, "Associated interview turn was not found.");
  }

  const resolvedKey = options.idempotencyKey ?? `retry-${attempt.id}-${options.requestId}`;
  const evaluation = await evaluateAttemptInternal({
    attempt,
    turn,
    session,
    userId,
    actorRole: options.actorRole,
    requestId: options.requestId,
    idempotencyKey: resolvedKey,
    idempotencyPersistence:
      options.idempotencyKey && requestHash
        ? {
            scope: "interview.retry_attempt",
            idempotencyKey: options.idempotencyKey,
            requestHash
          }
        : undefined
  });

  return {
    status: 201 as const,
    data: {
      evaluation: formatEvaluation(evaluation),
      retried: true,
      idempotent_replay: false
    }
  };
}

export async function getAttemptEvaluationStatus(userId: string, attemptId: string) {
  const attempt = await findAttemptByIdForUser(attemptId, userId);
  if (!attempt) {
    throw new AppError("ATTEMPT_NOT_FOUND", 404, "Interview attempt was not found.");
  }
  const evaluations = await listEvaluationsByAttemptForUser(attempt.id, userId);
  const latest = evaluations[evaluations.length - 1] ?? null;

  return {
    attempt_id: attempt.id,
    attempt_status: attempt.status,
    last_error_code: attempt.lastErrorCode,
    evaluation_count: evaluations.length,
    latest_evaluation: latest ? formatEvaluation(latest) : null,
    evaluations: evaluations.map(formatEvaluation)
  };
}

export async function requestSessionReportEvaluation(
  userId: string,
  sessionId: string,
  context: {
    requestId: string;
    actorRole: string;
    requestAiReport: boolean;
    idempotencyKey?: string | null;
  }
) {
  const session = await findSessionByIdForUser(userId, sessionId);
  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  let requestHash: string | null = null;
  if (context.idempotencyKey) {
    const idemCheck = await checkIdempotency({
      userId,
      scope: "interview.generate_report",
      idempotencyKey: context.idempotencyKey,
      payload: { session_id: session.id, request_ai_report: context.requestAiReport }
    });
    requestHash = idemCheck.requestHash;
    if (idemCheck.hit) {
      const existingByIdem = await findReportBySessionForUser(session.id, userId);
      if (existingByIdem && existingByIdem.status === "completed") {
        return {
          report_id: existingByIdem.id,
          session_id: session.id,
          status: existingByIdem.status,
          overall_score: existingByIdem.overallScore ?? null,
          generated_at: existingByIdem.generatedAt?.toISOString() ?? null,
          idempotent_replay: true
        };
      }
    }
  }

  const existingReport = await findReportBySessionForUser(session.id, userId);

  if (!context.requestAiReport) {
    return {
      status: existingReport?.status ?? "pending",
      report_id: existingReport?.id ?? null,
      session_id: session.id,
      idempotent_replay: false
    };
  }

  // One finalization produces one authoritative report: retrying after completion replays it without calling AI again.
  if (
    existingReport &&
    existingReport.status === "completed" &&
    existingReport.source === "ai_service"
  ) {
    if (context.idempotencyKey && requestHash) {
      await saveIdempotencyRecord({
        userId,
        scope: "interview.generate_report",
        idempotencyKey: context.idempotencyKey,
        requestHash,
        resourceType: "interview_report",
        resourceId: existingReport.id,
        responseStatus: 200
      });
    }
    return {
      report_id: existingReport.id,
      session_id: session.id,
      status: existingReport.status,
      overall_score: existingReport.overallScore ?? null,
      generated_at: existingReport.generatedAt?.toISOString() ?? null,
      idempotent_replay: true
    };
  }

  if (activeReportGenerationSessions.has(session.id)) {
    throw new AppError(
      "REPORT_GENERATION_IN_PROGRESS",
      409,
      "Report generation is already in progress for this session.",
      { retryable: true }
    );
  }

  activeReportGenerationSessions.add(session.id);
  try {
    const [turns, attempts, evaluations] = await Promise.all([
      listTurnsBySession(session.id),
      listAttemptsBySessionForUser(session.id, userId),
      listEvaluationsBySessionForUser(session.id, userId)
    ]);

    const latestEvalByTurn = new Map<string, EvaluationRow>();
    for (const ev of evaluations) {
      latestEvalByTurn.set(ev.turnId, ev);
    }
    const latestAttemptByTurn = new Map<string, AttemptRow>();
    for (const att of attempts) {
      latestAttemptByTurn.set(att.turnId, att);
    }

    const turnPayload = turns.map((t) => {
      const att = latestAttemptByTurn.get(t.id);
      const ev = latestEvalByTurn.get(t.id);
      return {
        turn_id: t.id,
        turn_order: t.turnOrder,
        question_text: t.questionText,
        transcript: att?.transcriptText ?? null,
        evaluation_status: ev?.status ?? null,
        overall_score: ev?.overallScore ?? null
      };
    });
    const reportInputDigest = sha256Hex(
      JSON.stringify({
        session_id: session.id,
        turn_eval_ids: turns.map((t) => latestEvalByTurn.get(t.id)?.id ?? null)
      })
    ).slice(0, 16);

    const aiReport = await generateSessionReportWithAi(
      {
        request_id: context.requestId,
        session_id: session.id,
        target_role: session.targetRole,
        company_name: session.companyName,
        experience_level: session.experienceLevel,
        interview_type: session.interviewType,
        locale: session.locale,
        turns: turnPayload
      },
      { requestId: context.requestId, idempotencyKey: `report-${session.id}-${reportInputDigest}` }
    );

    const now = new Date();
    const persisted = await db.transaction(async (tx) => {
      await lockSessionForUpdate(userId, session.id, tx);
      const current = await findReportBySessionForUser(session.id, userId, tx);
      if (current && current.status === "completed" && current.source === "ai_service") {
        return { row: current, replayed: true };
      }

      const [saved] = await tx
        .insert(interviewReports)
        .values({
          sessionId: session.id,
          userId,
          targetRole: session.targetRole,
          status: "completed",
          overallScore: aiReport.overall_score ?? null,
          dimensionScoresJson: aiReport.dimension_scores,
          strengthsJson: aiReport.strengths,
          weaknessesJson: aiReport.weaknesses,
          improvementSuggestionsJson: aiReport.improvement_suggestions,
          summaryText: aiReport.summary_text ?? null,
          starAnalysisJson: aiReport.star_analysis ?? null,
          evaluationVersion: aiReport.evaluation_version ?? null,
          rubricVersion: session.rubricVersion,
          modelManifestVersion: aiReport.model_manifest_version ?? session.modelManifestVersion,
          source: "ai_service",
          generatedAt: now,
          updatedAt: now
        })
        .onConflictDoUpdate({
          target: interviewReports.sessionId,
          set: {
            status: "completed",
            overallScore: aiReport.overall_score ?? null,
            dimensionScoresJson: aiReport.dimension_scores,
            strengthsJson: aiReport.strengths,
            weaknessesJson: aiReport.weaknesses,
            improvementSuggestionsJson: aiReport.improvement_suggestions,
            summaryText: aiReport.summary_text ?? null,
            starAnalysisJson: aiReport.star_analysis ?? null,
            evaluationVersion: aiReport.evaluation_version ?? null,
            modelManifestVersion: aiReport.model_manifest_version ?? session.modelManifestVersion,
            source: "ai_service",
            generatedAt: now,
            updatedAt: now
          }
        })
        .returning();

      if (!saved) throw new Error("Failed to persist interview report.");

      if (context.idempotencyKey && requestHash) {
        await saveIdempotencyRecord(
          {
            userId,
            scope: "interview.generate_report",
            idempotencyKey: context.idempotencyKey,
            requestHash,
            resourceType: "interview_report",
            resourceId: saved.id,
            responseStatus: 200
          },
          tx
        );
      }

      await writeAuditLog(
        {
          actorUserId: userId,
          actorRole: context.actorRole,
          action: "interview.report_generated",
          entityType: "interview_report",
          entityId: saved.id,
          requestId: context.requestId
        },
        tx
      );

      return { row: saved, replayed: false };
    });

    return {
      report_id: persisted.row.id,
      session_id: session.id,
      status: "completed",
      overall_score: persisted.row.overallScore ?? null,
      generated_at: persisted.row.generatedAt?.toISOString() ?? now.toISOString(),
      idempotent_replay: persisted.replayed
    };
  } catch (error) {
    const aiErr =
      error instanceof AiServiceError
        ? error
        : new AiServiceError("AI_SERVICE_UNREACHABLE", "AI report generation failed.", 503, true);

    // Never overwrite an already-completed authoritative report on failure.
    const current = await findReportBySessionForUser(session.id, userId);
    if (!current || current.status !== "completed") {
      await db
        .insert(interviewReports)
        .values({
          sessionId: session.id,
          userId,
          targetRole: session.targetRole,
          status: "failed",
          source: "ai_service"
        })
        .onConflictDoUpdate({
          target: interviewReports.sessionId,
          set: { status: "failed", updatedAt: new Date() }
        });
    }

    throw new AppError(aiErr.code, aiErr.statusCode ?? 503, aiErr.message, {
      retryable: aiErr.retryable
    });
  } finally {
    activeReportGenerationSessions.delete(session.id);
  }
}
