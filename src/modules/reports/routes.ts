import { Hono } from "hono";
import { and, asc, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import {
  interviewSessions,
  interviewTurnAttempts,
  interviewTurns,
  turnEvaluations
} from "../../db/schema/interview.js";
import { AppError } from "../../lib/errors.js";
import { getAuthUser, jsonData, parseUuidParam } from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { roundTo } from "../riasec/scorer.js";
import type { AppEnv } from "../../types/app.js";

export const reportRoutes = new Hono<AppEnv>();
reportRoutes.use("*", requireAuth);

reportRoutes.get("/interview/sessions/:id/report", async (c) => {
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

  const weakTurnIds: string[] = [];
  const sufficientTurnScores: number[] = [];
  const dimensionAccumulator: Record<string, { sum: number; count: number }> = {};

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
              improvement_tips: latestEval.improvementTipsJson,
              improved_example: latestEval.improvedExample,
              sufficiency_reasons: latestEval.sufficiencyReasonsJson,
              evaluator_source: latestEval.evaluatorSource,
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
    } else if (typeof latestEval.overall_score === "number") {
      sufficientTurnScores.push(latestEval.overall_score);
      if (latestEval.overall_score < 70) {
        weakTurnIds.push(turn.id);
      }
      for (const [dim, res] of Object.entries(latestEval.dimension_results)) {
        if (typeof res.level === "number") {
          const acc = dimensionAccumulator[dim] ?? { sum: 0, count: 0 };
          acc.sum += (res.level / res.max_score) * 100;
          acc.count += 1;
          dimensionAccumulator[dim] = acc;
        }
      }
    }

    return {
      turn_id: turn.id,
      turn_order: turn.turnOrder,
      question_version: turn.questionVersion,
      question_text: turn.questionText,
      question_type: turn.questionType,
      status: turn.status,
      retry_count: Math.max(0, attemptHistory.length - 1),
      latest_attempt: latestAttempt,
      attempt_history: attemptHistory
    };
  });

  const allTurnsSufficient =
    turns.length > 0 && sufficientTurnScores.length === turns.length;
  const sessionOverallScore = allTurnsSufficient
    ? roundTo(
        sufficientTurnScores.reduce((sum, score) => sum + score, 0) /
          sufficientTurnScores.length,
        2
      )
    : null;

  const dimensionAverages = Object.fromEntries(
    Object.entries(dimensionAccumulator).map(([dim, acc]) => [
      dim,
      roundTo(acc.sum / acc.count, 2)
    ])
  );

  return jsonData(c, {
    session: {
      id: session.id,
      career_slug: session.careerSlug,
      target_role: session.targetRole,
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
      status: allTurnsSufficient ? "SUFFICIENT" : "INSUFFICIENT_EVIDENCE",
      overall_score: sessionOverallScore,
      sufficient_turns: sufficientTurnScores.length,
      total_turns: turns.length,
      dimension_scores: dimensionAverages,
      weak_turn_ids: weakTurnIds
    },
    turns: turnReports,
    evaluation_limits:
      "Rapor ini hanya berdasarkan kutipan bukti yang diverifikasi pada transkrip jawaban menggunakan rubrik STAR terversi. INKARIER adalah alat latihan mandiri, bukan keputusan seleksi HRD atau psikotes."
  });
});

export default reportRoutes;
