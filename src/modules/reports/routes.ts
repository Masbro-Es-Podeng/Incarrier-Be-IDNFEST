import { Hono } from "hono";
import { and, asc, desc, eq, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import {
  interviewReports,
  interviewSessions,
  interviewTurnAttempts,
  interviewTurns,
  turnEvaluations
} from "../../db/schema/interview.js";
import { env } from "../../config/env.js";
import { AppError } from "../../lib/errors.js";
import {
  getAuthUser,
  jsonData,
  parseJsonBody,
  parseQueryParam,
  parseUuidParam
} from "../../lib/http.js";
import { roundTo } from "../../lib/math.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireOnboardingComplete } from "../../middleware/guards.js";
import { rateLimit } from "../../middleware/rate-limit.js";
import {
  generateSessionCoachingReview,
  generateSessionCoachingSummary,
  generateTurnCoachingInstructor,
  listSessionCoachingArtifacts
} from "./coaching.js";
import type { AppEnv } from "../../types/app.js";

const coachingReviewBodySchema = z
  .object({
    force_refresh: z.boolean().optional().default(false)
  })
  .strict()
  .optional()
  .default({});

const coachingSummaryBodySchema = z
  .object({
    style: z.enum(["brief", "detailed", "bullet_points"]).optional().default("brief"),
    force_refresh: z.boolean().optional().default(false)
  })
  .strict()
  .optional()
  .default({});

const coachingInstructorBodySchema = z
  .object({
    turn_id: z.string().uuid(),
    user_question: z.string().trim().max(1000).nullable().optional(),
    force_refresh: z.boolean().optional().default(false)
  })
  .strict();

export const reportRoutes = new Hono<AppEnv>();
reportRoutes.use("/reports", requireAuth, requireOnboardingComplete);
reportRoutes.use("/reports/*", requireAuth, requireOnboardingComplete);
reportRoutes.use("/interview/sessions/:id/report", requireAuth, requireOnboardingComplete);
reportRoutes.use("/interview/sessions/:id/coaching", requireAuth, requireOnboardingComplete);
reportRoutes.use("/interview/sessions/:id/coaching/*", requireAuth, requireOnboardingComplete);
reportRoutes.use(
  "/interview/sessions/:id/coaching/*",
  rateLimit({
    bucket: "ai_coaching",
    limit: env.EVALUATION_RATE_LIMIT_MAX,
    windowMs: env.RATE_LIMIT_WINDOW_MS
  })
);

async function buildSessionReport(userId: string, sessionId: string) {
  const [session] = await db
    .select()
    .from(interviewSessions)
    .where(and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, userId)))
    .limit(1);

  if (!session) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  const [storedReportRows, turns, attempts, evaluations] = await Promise.all([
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
      .where(
        and(eq(turnEvaluations.sessionId, session.id), eq(turnEvaluations.userId, userId))
      )
      .orderBy(asc(turnEvaluations.evaluationNumber))
  ]);

  const storedReport = storedReportRows[0] ?? null;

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

  const weakTurnIds: string[] = [];
  const sufficientTurnScores: number[] = [];
  const dimensionAccumulator: Record<string, { sum: number; count: number }> = {};
  const collectedStrengths: string[] = [];
  const collectedWeaknesses: string[] = [];
  const collectedSuggestions: string[] = [];

  const turnReports = turns.map((turn) => {
    const turnAttempts = attemptsByTurn.get(turn.id) ?? [];
    const attemptHistory = turnAttempts.map((att) => {
      const attEvals = evalsByAttempt.get(att.id) ?? [];
      const latestEval = attEvals[attEvals.length - 1] ?? null;
      return {
        attempt_id: att.id,
        attempt_number: att.attemptNumber,
        status: att.status,
        transcript_source: att.transcriptSource,
        transcript_edited: att.transcriptEdited,
        transcript_version: att.transcriptVersion,
        submitted_at: att.submittedAt?.toISOString() ?? null,
        evaluation_count: attEvals.length,
        latest_evaluation: latestEval
          ? {
              id: latestEval.id,
              evaluation_number: latestEval.evaluationNumber,
              status: latestEval.status,
              overall_score: latestEval.overallScore,
              dimension_results: latestEval.dimensionResultsJson,
              evidence_quotes: latestEval.evidenceQuotesJson,
              missing_aspects: latestEval.missingAspectsJson,
              strengths: latestEval.strengthsJson,
              weaknesses: latestEval.weaknessesJson,
              improvement_tips: latestEval.improvementTipsJson,
              improved_example: latestEval.improvedExample,
              star_analysis: latestEval.starAnalysisJson,
              sufficiency_reasons: latestEval.sufficiencyReasonsJson,
              evaluator_source: latestEval.evaluatorSource,
              evaluation_version: latestEval.evaluationVersion,
              rubric_version: latestEval.rubricVersion,
              model_manifest_version: latestEval.modelManifestVersion,
              created_at: latestEval.createdAt.toISOString()
            }
          : null
      };
    });

    const latestAttempt = attemptHistory[attemptHistory.length - 1] ?? null;
    const latestEval = latestAttempt?.latest_evaluation ?? null;

    if (!latestEval || latestEval.status === "INSUFFICIENT_EVIDENCE") {
      weakTurnIds.push(turn.id);
    } else {
      if (typeof latestEval.overall_score === "number") {
        sufficientTurnScores.push(latestEval.overall_score);
        if (latestEval.overall_score < 70) {
          weakTurnIds.push(turn.id);
        }
      }
      for (const [dim, res] of Object.entries(latestEval.dimension_results)) {
        if (typeof res.level === "number") {
          const maxScore = res.max_score > 0 ? res.max_score : 100;
          const normalized = maxScore === 100 ? res.level : (res.level / maxScore) * 100;
          const acc = dimensionAccumulator[dim] ?? { sum: 0, count: 0 };
          acc.sum += normalized;
          acc.count += 1;
          dimensionAccumulator[dim] = acc;
        }
      }
    }

    if (latestEval) {
      collectedStrengths.push(...latestEval.strengths);
      collectedWeaknesses.push(...latestEval.weaknesses);
      collectedSuggestions.push(...latestEval.improvement_tips);
    }

    return {
      turn_id: turn.id,
      turn_order: turn.turnOrder,
      speaker: turn.speaker,
      is_follow_up: turn.isFollowUp,
      parent_turn_id: turn.parentTurnId,
      question_version: turn.questionVersion,
      question_text: turn.questionText,
      question_type: turn.questionType,
      status: turn.status,
      retry_count: Math.max(0, attemptHistory.length - 1),
      latest_attempt: latestAttempt,
      attempt_history: attemptHistory
    };
  });

  // Never fabricate a score: use AI session report score if present, otherwise average only AI-provided turn scores.
  const overallScore =
    storedReport?.overallScore ??
    (turns.length > 0 && sufficientTurnScores.length === turns.length
      ? roundTo(
          sufficientTurnScores.reduce((sum, score) => sum + score, 0) /
            sufficientTurnScores.length,
          2
        )
      : null);

  const dimensionAverages =
    storedReport && Object.keys(storedReport.dimensionScoresJson).length > 0
      ? storedReport.dimensionScoresJson
      : Object.fromEntries(
          Object.entries(dimensionAccumulator).map(([dim, acc]) => [
            dim,
            roundTo(acc.sum / acc.count, 2)
          ])
        );

  const evaluatedCount = turnReports.filter((t) => t.latest_attempt?.latest_evaluation).length;
  const sufficientCount = turnReports.filter(
    (t) => t.latest_attempt?.latest_evaluation?.status === "SUFFICIENT"
  ).length;

  const evaluationStatus = storedReport
    ? storedReport.status
    : evaluatedCount === 0
      ? "pending"
      : evaluatedCount < turns.length
        ? "processing"
        : "completed";

  return {
    report_id: storedReport?.id ?? null,
    session: {
      id: session.id,
      interview_target_id: session.interviewTargetId,
      target_role: session.targetRole,
      company_name: session.companyName,
      interview_type: session.interviewType,
      experience_level: session.experienceLevel,
      locale: session.locale,
      modality: session.modality,
      total_questions: session.totalQuestions,
      status: session.status,
      rubric_version: session.rubricVersion,
      model_manifest_version: session.modelManifestVersion,
      started_at: session.startedAt?.toISOString() ?? null,
      completed_at: session.completedAt?.toISOString() ?? null
    },
    summary: {
      evaluation_status: evaluationStatus,
      status:
        turns.length > 0 && sufficientCount === turns.length
          ? "SUFFICIENT"
          : "INSUFFICIENT_EVIDENCE",
      overall_score: overallScore,
      sufficient_turns: sufficientCount,
      evaluated_turns: evaluatedCount,
      total_turns: turns.length,
      dimension_scores: dimensionAverages,
      strengths:
        storedReport && storedReport.strengthsJson.length > 0
          ? storedReport.strengthsJson
          : Array.from(new Set(collectedStrengths)),
      weaknesses:
        storedReport && storedReport.weaknessesJson.length > 0
          ? storedReport.weaknessesJson
          : Array.from(new Set(collectedWeaknesses)),
      improvement_suggestions:
        storedReport && storedReport.improvementSuggestionsJson.length > 0
          ? storedReport.improvementSuggestionsJson
          : Array.from(new Set(collectedSuggestions)),
      summary_text: storedReport?.summaryText ?? null,
      star_analysis: storedReport?.starAnalysisJson ?? null,
      evaluation_version: storedReport?.evaluationVersion ?? null,
      weak_turn_ids: weakTurnIds
    },
    turns: turnReports,
    evaluation_limits:
      "Rapor ini menyajikan hasil evaluasi AI/ML yang tersimpan dan bukti kutipan yang diverifikasi pada transkrip jawaban. INKARIER adalah platform latihan wawancara kerja, bukan keputusan rekrutmen."
  };
}

reportRoutes.get("/reports", async (c) => {
  const user = getAuthUser(c);
  const rawLimit = Number(parseQueryParam(c, "limit") ?? 20);
  const rawOffset = Number(parseQueryParam(c, "offset") ?? 0);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(1, Math.trunc(rawLimit)), 100) : 20;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.trunc(rawOffset)) : 0;

  const [reports, sessions] = await Promise.all([
    db
      .select()
      .from(interviewReports)
      .where(eq(interviewReports.userId, user.id))
      .orderBy(desc(interviewReports.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select()
      .from(interviewSessions)
      .where(eq(interviewSessions.userId, user.id))
  ]);

  const sessionById = new Map(sessions.map((s) => [s.id, s]));

  // Only return reports that are actually persisted in interview_reports.
  const items = reports
    .map((rep) => {
      const s = sessionById.get(rep.sessionId);
      if (!s) return null;
      return {
        report_id: rep.id,
        session_id: s.id,
        target_role: rep.targetRole || s.targetRole,
        company_name: s.companyName,
        interview_type: s.interviewType,
        modality: s.modality,
        session_status: s.status,
        evaluation_status: rep.status,
        overall_score: rep.overallScore ?? null,
        evaluation_version: rep.evaluationVersion ?? null,
        generated_at: rep.generatedAt?.toISOString() ?? null,
        created_at: rep.createdAt.toISOString(),
        completed_at: s.completedAt?.toISOString() ?? null
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return jsonData(c, {
    reports: items,
    total: items.length
  });
});

reportRoutes.get("/reports/:id", async (c) => {
  const user = getAuthUser(c);
  const id = parseUuidParam(c.req.param("id"), "id");

  const [reportRow] = await db
    .select()
    .from(interviewReports)
    .where(
      and(
        eq(interviewReports.userId, user.id),
        or(eq(interviewReports.id, id), eq(interviewReports.sessionId, id))
      )
    )
    .limit(1);

  if (!reportRow) {
    throw new AppError("REPORT_NOT_FOUND", 404, "Interview report was not found.");
  }

  const report = await buildSessionReport(user.id, reportRow.sessionId);
  return jsonData(c, report);
});

reportRoutes.get("/interview/sessions/:id/report", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const report = await buildSessionReport(user.id, sessionId);
  return jsonData(c, report);
});

reportRoutes.get("/interview/sessions/:id/coaching", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const data = await listSessionCoachingArtifacts(user.id, sessionId);
  return jsonData(c, data);
});

reportRoutes.post("/interview/sessions/:id/coaching/review", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const body = await parseJsonBody(c, coachingReviewBodySchema);
  const data = await generateSessionCoachingReview({
    userId: user.id,
    sessionId,
    requestId: c.get("requestId"),
    forceRefresh: body.force_refresh,
    idempotencyKey: c.req.header("Idempotency-Key")
  });
  return jsonData(c, data);
});

reportRoutes.post("/interview/sessions/:id/coaching/summary", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const body = await parseJsonBody(c, coachingSummaryBodySchema);
  const data = await generateSessionCoachingSummary({
    userId: user.id,
    sessionId,
    requestId: c.get("requestId"),
    style: body.style,
    forceRefresh: body.force_refresh,
    idempotencyKey: c.req.header("Idempotency-Key")
  });
  return jsonData(c, data);
});

reportRoutes.post("/interview/sessions/:id/coaching/instructor", async (c) => {
  const user = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");
  const body = await parseJsonBody(c, coachingInstructorBodySchema);
  const data = await generateTurnCoachingInstructor({
    userId: user.id,
    sessionId,
    turnId: body.turn_id,
    requestId: c.get("requestId"),
    userQuestion: body.user_question,
    forceRefresh: body.force_refresh,
    idempotencyKey: c.req.header("Idempotency-Key")
  });
  return jsonData(c, data);
});

export default reportRoutes;
