import { createHash } from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import {
  coachingArtifacts,
  interviewReports,
  interviewSessions,
  interviewTurnAttempts,
  interviewTurns,
  turnEvaluations
} from "../../db/schema/interview.js";
import { AppError } from "../../lib/errors.js";
import {
  AiServiceError,
  mapBeExperienceLevelToAi,
  mapBeLocaleToAiLanguage,
  requestCoachingInstructorWithAi,
  requestCoachingReviewWithAi,
  requestCoachingSummaryWithAi,
  type AiCoachingSummaryStyle
} from "../../services/ai-service.client.js";

const inFlightCoaching = new Set<string>();

function normalizeDimensionScoresForAi(
  dimResults: Record<string, { level: number | null; max_score: number }>
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, val] of Object.entries(dimResults)) {
    if (typeof val?.level === "number") {
      const maxScore = val.max_score > 0 ? val.max_score : 100;
      const pct = maxScore === 100 ? val.level : (val.level / maxScore) * 100;
      const low = key.trim().toLowerCase();
      out[low === "clarity" ? "communication_clarity" : low] = Math.round(pct * 100) / 100;
    }
  }
  return out;
}

function serializeArtifact(row: typeof coachingArtifacts.$inferSelect) {
  return {
    id: row.id,
    artifact_type: row.artifactType,
    artifact_role: "derived_coaching" as const,
    canonical_score_authority: false as const,
    variant_key: row.variantKey,
    session_id: row.sessionId,
    report_id: row.reportId,
    turn_id: row.turnId,
    attempt_id: row.attemptId,
    locale: row.locale,
    status: row.status,
    source: row.source,
    payload: row.payloadJson,
    provenance: {
      model: row.modelName,
      prompt_version: row.promptVersion,
      rubric_version: row.rubricVersion,
      extractor_version: row.extractorVersion,
      ai_request_id: row.aiRequestId
    },
    error_code: row.errorCode,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString()
  };
}

function mapCoachingAiError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof AiServiceError) {
    if (error.code === "AI_SERVICE_INVALID_RESPONSE") {
      return new AppError(
        "AI_COACHING_INVALID_RESPONSE",
        502,
        "Layanan AI mengembalikan format coaching yang tidak valid. Laporan resmi tetap aman dan Anda dapat mencoba lagi.",
        { retryable: true }
      );
    }
    if (error.code === "AI_SERVICE_TIMEOUT") {
      return new AppError(
        "AI_COACHING_TIMEOUT",
        504,
        "Permintaan coaching AI melebihi batas waktu. Laporan resmi tetap tersimpan dan Anda dapat mencoba lagi.",
        { retryable: true }
      );
    }
    return new AppError(
      "AI_COACHING_UNAVAILABLE",
      503,
      "Layanan coaching AI sedang tidak tersedia. Laporan resmi tetap tersimpan dan Anda dapat mencoba lagi.",
      { retryable: true }
    );
  }
  return new AppError(
    "AI_COACHING_UNAVAILABLE",
    503,
    "Gagal menyusun coaching AI. Silakan coba lagi.",
    { retryable: true }
  );
}

async function loadOwnedSessionTurns(userId: string, sessionId: string) {
  const [session] = await db
    .select()
    .from(interviewSessions)
    .where(and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, userId)))
    .limit(1);

  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  const [reportRows, turns, attempts, evaluations] = await Promise.all([
    db
      .select()
      .from(interviewReports)
      .where(and(eq(interviewReports.sessionId, session.id), eq(interviewReports.userId, userId)))
      .limit(1),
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
          eq(interviewTurnAttempts.userId, userId)
        )
      )
      .orderBy(asc(interviewTurnAttempts.attemptNumber)),
    db
      .select()
      .from(turnEvaluations)
      .where(and(eq(turnEvaluations.sessionId, session.id), eq(turnEvaluations.userId, userId)))
      .orderBy(asc(turnEvaluations.evaluationNumber))
  ]);

  const latestAttemptByTurn = new Map<string, (typeof attempts)[number]>();
  for (const att of attempts) {
    latestAttemptByTurn.set(att.turnId, att);
  }

  const latestEvalByAttempt = new Map<string, (typeof evaluations)[number]>();
  for (const ev of evaluations) {
    latestEvalByAttempt.set(ev.attemptId, ev);
  }

  const aiTurns = turns
    .map((turn) => {
      const att = latestAttemptByTurn.get(turn.id);
      if (!att || !att.transcriptText.trim()) return null;
      const ev = latestEvalByAttempt.get(att.id);
      return {
        turn_id: turn.id,
        question_id: turn.id,
        question: turn.questionText,
        transcript: att.transcriptText,
        overall_score: ev?.overallScore ?? null,
        dimension_scores: ev ? normalizeDimensionScoresForAi(ev.dimensionResultsJson) : {},
        evaluation_status: ev?.status ?? null,
        verified_quotes: ev ? ev.evidenceQuotesJson.map((q) => q.quote).filter(Boolean) : []
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    session,
    report: reportRows[0] ?? null,
    turns,
    latestAttemptByTurn,
    aiTurns
  };
}

async function upsertArtifact(params: {
  userId: string;
  sessionId: string;
  reportId: string | null;
  turnId: string | null;
  attemptId: string | null;
  artifactType: "review" | "summary" | "instructor";
  variantKey: string;
  cacheKey: string;
  locale: string;
  status: "completed" | "failed";
  source: string | null;
  payloadJson: Record<string, unknown> | null;
  modelName: string | null;
  promptVersion: string | null;
  rubricVersion: string | null;
  extractorVersion: string | null;
  aiRequestId: string | null;
  errorCode: string | null;
}) {
  const now = new Date();
  const [saved] = await db
    .insert(coachingArtifacts)
    .values({
      userId: params.userId,
      sessionId: params.sessionId,
      reportId: params.reportId,
      turnId: params.turnId,
      attemptId: params.attemptId,
      artifactType: params.artifactType,
      variantKey: params.variantKey,
      cacheKey: params.cacheKey,
      locale: params.locale,
      status: params.status,
      source: params.source,
      payloadJson: params.payloadJson,
      modelName: params.modelName,
      promptVersion: params.promptVersion,
      rubricVersion: params.rubricVersion,
      extractorVersion: params.extractorVersion,
      aiRequestId: params.aiRequestId,
      errorCode: params.errorCode,
      createdAt: now,
      updatedAt: now
    })
    .onConflictDoUpdate({
      target: [coachingArtifacts.userId, coachingArtifacts.cacheKey],
      set: {
        reportId: params.reportId,
        attemptId: params.attemptId,
        status: params.status,
        source: params.source,
        payloadJson: params.payloadJson,
        modelName: params.modelName,
        promptVersion: params.promptVersion,
        rubricVersion: params.rubricVersion,
        extractorVersion: params.extractorVersion,
        aiRequestId: params.aiRequestId,
        errorCode: params.errorCode,
        updatedAt: now
      }
    })
    .returning();

  return saved!;
}

export async function listSessionCoachingArtifacts(userId: string, sessionId: string) {
  const [session] = await db
    .select({ id: interviewSessions.id })
    .from(interviewSessions)
    .where(and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, userId)))
    .limit(1);

  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  const rows = await db
    .select()
    .from(coachingArtifacts)
    .where(and(eq(coachingArtifacts.userId, userId), eq(coachingArtifacts.sessionId, sessionId)))
    .orderBy(desc(coachingArtifacts.updatedAt));

  const review = rows.find((r) => r.artifactType === "review") ?? null;
  const summaries = rows.filter((r) => r.artifactType === "summary").map(serializeArtifact);
  const instructors = rows.filter((r) => r.artifactType === "instructor").map(serializeArtifact);

  return {
    session_id: sessionId,
    canonical_score_authority: false as const,
    review: review ? serializeArtifact(review) : null,
    summaries,
    instructors
  };
}

export async function generateSessionCoachingReview(params: {
  userId: string;
  sessionId: string;
  requestId: string;
  forceRefresh?: boolean;
  idempotencyKey?: string | null;
}) {
  const { session, report, aiTurns } = await loadOwnedSessionTurns(
    params.userId,
    params.sessionId
  );
  if (aiTurns.length === 0) {
    throw new AppError(
      "NO_ANSWERED_TURNS",
      409,
      "Belum ada jawaban tersimpan pada sesi ini untuk dibuatkan review coaching."
    );
  }

  const aiLanguage = mapBeLocaleToAiLanguage(session.locale);
  const cacheKey = `review:${session.id}:${session.locale}`;

  if (!params.forceRefresh) {
    const [existing] = await db
      .select()
      .from(coachingArtifacts)
      .where(
        and(eq(coachingArtifacts.userId, params.userId), eq(coachingArtifacts.cacheKey, cacheKey))
      )
      .limit(1);
    if (existing && existing.status === "completed" && existing.payloadJson) {
      return {
        artifact: serializeArtifact(existing),
        cached: true,
        canonical_score_unchanged: true as const
      };
    }
  }

  const lockKey = `${params.userId}:${cacheKey}`;
  if (inFlightCoaching.has(lockKey)) {
    throw new AppError(
      "COACHING_GENERATION_IN_PROGRESS",
      409,
      "Permintaan review coaching untuk sesi ini sedang diproses. Mohon tunggu sebentar.",
      { retryable: true }
    );
  }
  inFlightCoaching.add(lockKey);

  try {
    const aiRes = await requestCoachingReviewWithAi(
      {
        request_id: params.requestId,
        session_id: session.id,
        target_role: session.targetRole,
        language: aiLanguage,
        turns: aiTurns
      },
      {
        requestId: params.requestId,
        idempotencyKey: params.idempotencyKey?.trim() || `${cacheKey}:${params.forceRefresh ? "refresh" : "v1"}`
      }
    );

    // Strip any duplicate score authority framing; review is strictly derived coaching.
    const derivedPayload: Record<string, unknown> = {
      verdict: aiRes.verdict,
      dimension_reviews: aiRes.dimension_reviews,
      strengths: aiRes.strengths,
      improvement_areas: aiRes.improvement_areas,
      detected_mistakes: aiRes.detected_mistakes,
      actionable_checklist: aiRes.actionable_checklist,
      review_narrative: aiRes.review_narrative,
      limitations: aiRes.limitations,
      validation_warnings: aiRes.validation_warnings,
      data_provenance: aiRes.data_provenance
    };

    const saved = await upsertArtifact({
      userId: params.userId,
      sessionId: session.id,
      reportId: report?.id ?? null,
      turnId: null,
      attemptId: null,
      artifactType: "review",
      variantKey: "default",
      cacheKey,
      locale: session.locale,
      status: "completed",
      source: aiRes.source,
      payloadJson: derivedPayload,
      modelName: aiRes.metadata.model,
      promptVersion: aiRes.metadata.prompt_version ?? null,
      rubricVersion: aiRes.metadata.rubric_version,
      extractorVersion: aiRes.metadata.extractor_version,
      aiRequestId: aiRes.request_id ?? params.requestId,
      errorCode: null
    });

    return {
      artifact: serializeArtifact(saved),
      cached: false,
      canonical_score_unchanged: true as const
    };
  } catch (error) {
    const mapped = mapCoachingAiError(error);
    await upsertArtifact({
      userId: params.userId,
      sessionId: session.id,
      reportId: report?.id ?? null,
      turnId: null,
      attemptId: null,
      artifactType: "review",
      variantKey: "default",
      cacheKey,
      locale: session.locale,
      status: "failed",
      source: null,
      payloadJson: null,
      modelName: null,
      promptVersion: null,
      rubricVersion: session.rubricVersion ?? null,
      extractorVersion: null,
      aiRequestId: params.requestId,
      errorCode: mapped.code
    }).catch(() => {});
    throw mapped;
  } finally {
    inFlightCoaching.delete(lockKey);
  }
}

export async function generateSessionCoachingSummary(params: {
  userId: string;
  sessionId: string;
  requestId: string;
  style: AiCoachingSummaryStyle;
  forceRefresh?: boolean;
  idempotencyKey?: string | null;
}) {
  const { session, report, aiTurns } = await loadOwnedSessionTurns(
    params.userId,
    params.sessionId
  );
  if (aiTurns.length === 0) {
    throw new AppError(
      "NO_ANSWERED_TURNS",
      409,
      "Belum ada jawaban tersimpan pada sesi ini untuk diringkas."
    );
  }

  const aiLanguage = mapBeLocaleToAiLanguage(session.locale);
  const cacheKey = `summary:${session.id}:${params.style}:${session.locale}`;

  if (!params.forceRefresh) {
    const [existing] = await db
      .select()
      .from(coachingArtifacts)
      .where(
        and(eq(coachingArtifacts.userId, params.userId), eq(coachingArtifacts.cacheKey, cacheKey))
      )
      .limit(1);
    if (existing && existing.status === "completed" && existing.payloadJson) {
      return {
        artifact: serializeArtifact(existing),
        cached: true,
        canonical_score_unchanged: true as const
      };
    }
  }

  const lockKey = `${params.userId}:${cacheKey}`;
  if (inFlightCoaching.has(lockKey)) {
    throw new AppError(
      "COACHING_GENERATION_IN_PROGRESS",
      409,
      "Permintaan ringkasan coaching sedang diproses. Mohon tunggu sebentar.",
      { retryable: true }
    );
  }
  inFlightCoaching.add(lockKey);

  try {
    const aiRes = await requestCoachingSummaryWithAi(
      {
        request_id: params.requestId,
        session_id: session.id,
        target_role: session.targetRole,
        language: aiLanguage,
        style: params.style,
        turns: aiTurns
      },
      {
        requestId: params.requestId,
        idempotencyKey: params.idempotencyKey?.trim() || `${cacheKey}:${params.forceRefresh ? "refresh" : "v1"}`
      }
    );

    const derivedPayload: Record<string, unknown> = {
      style: aiRes.style,
      executive_summary: aiRes.executive_summary,
      key_points: aiRes.key_points,
      verified_highlights: aiRes.verified_highlights,
      top_gaps: aiRes.top_gaps,
      next_focus: aiRes.next_focus,
      metrics: aiRes.metrics,
      validation_warnings: aiRes.validation_warnings,
      data_provenance: aiRes.data_provenance
    };

    const saved = await upsertArtifact({
      userId: params.userId,
      sessionId: session.id,
      reportId: report?.id ?? null,
      turnId: null,
      attemptId: null,
      artifactType: "summary",
      variantKey: params.style,
      cacheKey,
      locale: session.locale,
      status: "completed",
      source: aiRes.source,
      payloadJson: derivedPayload,
      modelName: aiRes.metadata.model,
      promptVersion: aiRes.metadata.prompt_version ?? null,
      rubricVersion: aiRes.metadata.rubric_version,
      extractorVersion: aiRes.metadata.extractor_version,
      aiRequestId: aiRes.request_id ?? params.requestId,
      errorCode: null
    });

    return {
      artifact: serializeArtifact(saved),
      cached: false,
      canonical_score_unchanged: true as const
    };
  } catch (error) {
    const mapped = mapCoachingAiError(error);
    await upsertArtifact({
      userId: params.userId,
      sessionId: session.id,
      reportId: report?.id ?? null,
      turnId: null,
      attemptId: null,
      artifactType: "summary",
      variantKey: params.style,
      cacheKey,
      locale: session.locale,
      status: "failed",
      source: null,
      payloadJson: null,
      modelName: null,
      promptVersion: null,
      rubricVersion: session.rubricVersion ?? null,
      extractorVersion: null,
      aiRequestId: params.requestId,
      errorCode: mapped.code
    }).catch(() => {});
    throw mapped;
  } finally {
    inFlightCoaching.delete(lockKey);
  }
}

export async function generateTurnCoachingInstructor(params: {
  userId: string;
  sessionId: string;
  turnId: string;
  requestId: string;
  userQuestion?: string | null;
  forceRefresh?: boolean;
  idempotencyKey?: string | null;
}) {
  const { session, report, turns, latestAttemptByTurn } = await loadOwnedSessionTurns(
    params.userId,
    params.sessionId
  );

  const turn = turns.find((t) => t.id === params.turnId);
  if (!turn) {
    throw new AppError("TURN_NOT_FOUND", 404, "Interview turn was not found in this session.");
  }

  const attempt = latestAttemptByTurn.get(turn.id);
  if (!attempt || !attempt.transcriptText.trim()) {
    throw new AppError(
      "TURN_NOT_ANSWERED",
      409,
      "Pertanyaan ini belum memiliki jawaban tersimpan untuk didiagnosis oleh instruktur AI."
    );
  }

  const aiLanguage = mapBeLocaleToAiLanguage(session.locale);
  const aiExperience = mapBeExperienceLevelToAi(session.experienceLevel);
  const trimmedQuestion = params.userQuestion?.trim() || null;
  const questionHash = trimmedQuestion
    ? createHash("sha256").update(trimmedQuestion).digest("hex").slice(0, 12)
    : "default";
  const variantKey = `${turn.id}:${questionHash}`;
  const cacheKey = `instructor:${turn.id}:${attempt.id}:${questionHash}:${session.locale}`;

  if (!params.forceRefresh) {
    const [existing] = await db
      .select()
      .from(coachingArtifacts)
      .where(
        and(eq(coachingArtifacts.userId, params.userId), eq(coachingArtifacts.cacheKey, cacheKey))
      )
      .limit(1);
    if (existing && existing.status === "completed" && existing.payloadJson) {
      return {
        artifact: serializeArtifact(existing),
        cached: true,
        canonical_score_unchanged: true as const
      };
    }
  }

  const lockKey = `${params.userId}:${cacheKey}`;
  if (inFlightCoaching.has(lockKey)) {
    throw new AppError(
      "COACHING_GENERATION_IN_PROGRESS",
      409,
      "Diagnosis instruktur AI untuk pertanyaan ini sedang diproses.",
      { retryable: true }
    );
  }
  inFlightCoaching.add(lockKey);

  try {
    const aiRes = await requestCoachingInstructorWithAi(
      {
        request_id: params.requestId,
        turn_id: turn.id,
        question_id: turn.id,
        question: turn.questionText,
        transcript: attempt.transcriptText,
        target_role: session.targetRole,
        experience_level: aiExperience,
        language: aiLanguage,
        user_question: trimmedQuestion
      },
      {
        requestId: params.requestId,
        idempotencyKey: params.idempotencyKey?.trim() || `${cacheKey}:${params.forceRefresh ? "refresh" : "v1"}`
      }
    );

    // Derived output only — raw transcript is NOT stored again in coaching_artifacts.
    const derivedPayload: Record<string, unknown> = {
      overall_status: aiRes.overall_status,
      mistakes: aiRes.mistakes,
      mistake_count_by_severity: aiRes.mistake_count_by_severity,
      instructor_guidance: aiRes.instructor_guidance,
      step_by_step_fix: aiRes.step_by_step_fix,
      practice_drill: aiRes.practice_drill,
      answer_structure_template: aiRes.answer_structure_template,
      validation_warnings: aiRes.validation_warnings,
      data_provenance: aiRes.data_provenance
    };

    const saved = await upsertArtifact({
      userId: params.userId,
      sessionId: session.id,
      reportId: report?.id ?? null,
      turnId: turn.id,
      attemptId: attempt.id,
      artifactType: "instructor",
      variantKey,
      cacheKey,
      locale: session.locale,
      status: "completed",
      source: aiRes.source,
      payloadJson: derivedPayload,
      modelName: aiRes.metadata.model,
      promptVersion: aiRes.metadata.prompt_version ?? null,
      rubricVersion: aiRes.metadata.rubric_version,
      extractorVersion: aiRes.metadata.extractor_version,
      aiRequestId: aiRes.request_id ?? params.requestId,
      errorCode: null
    });

    return {
      artifact: serializeArtifact(saved),
      cached: false,
      canonical_score_unchanged: true as const
    };
  } catch (error) {
    const mapped = mapCoachingAiError(error);
    await upsertArtifact({
      userId: params.userId,
      sessionId: session.id,
      reportId: report?.id ?? null,
      turnId: turn.id,
      attemptId: attempt.id,
      artifactType: "instructor",
      variantKey,
      cacheKey,
      locale: session.locale,
      status: "failed",
      source: null,
      payloadJson: null,
      modelName: null,
      promptVersion: null,
      rubricVersion: session.rubricVersion ?? null,
      extractorVersion: null,
      aiRequestId: params.requestId,
      errorCode: mapped.code
    }).catch(() => {});
    throw mapped;
  } finally {
    inFlightCoaching.delete(lockKey);
  }
}
