import { Hono } from "hono";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import {
  interviewReports,
  interviewSessions,
  interviewTargets,
  turnEvaluations
} from "../../db/schema/interview.js";
import { userActivityDays, userProfiles } from "../../db/schema/profile.js";
import { AppError } from "../../lib/errors.js";
import { getAuthUser, jsonData, parseQueryParam } from "../../lib/http.js";
import { roundTo } from "../../lib/math.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireOnboardingComplete } from "../../middleware/guards.js";
import { getLearningOverview } from "../learning/service.js";
import {
  AiServiceError,
  analyzeTrackingWithAi,
  mapBeLocaleToAiLanguage
} from "../../services/ai-service.client.js";
import { getRoutingState } from "../../services/routing-state.js";
import type { AppEnv } from "../../types/app.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function evaluateTrackingCompatibility(
  records: Array<{
    session_id: string;
    interview_target_id: string | null;
    target_role: string;
    rubric_version: string | null;
    locale: string;
    overall_score: number | null;
  }>
) {
  const scored = records.filter((r) => typeof r.overall_score === "number");
  const rubricVersions = Array.from(
    new Set(
      scored
        .map((r) => r.rubric_version)
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    )
  ).sort();
  const locales = Array.from(new Set(scored.map((r) => r.locale.trim()).filter(Boolean))).sort();
  const targetKeys = Array.from(
    new Set(
      scored.map((r) =>
        r.interview_target_id
          ? `target:${r.interview_target_id}`
          : `role:${r.target_role.trim().toLowerCase()}`
      )
    )
  ).sort();

  const reasons: string[] = [];
  if (scored.length === 0) {
    reasons.push("Belum ada sesi wawancara selesai dengan evaluasi valid untuk dianalisis.");
  } else if (scored.length < 2) {
    reasons.push("Minimal 2 sesi wawancara selesai yang kompatibel diperlukan sebelum tren dapat ditampilkan.");
  }
  if (targetKeys.length > 1) {
    reasons.push("Sesi berasal dari beberapa target karier berbeda. Pilih satu target untuk perbandingan yang valid.");
  }
  if (rubricVersions.length > 1) {
    reasons.push("Skor dari versi rubrik berbeda tidak dibandingkan tanpa pemetaan kompatibilitas yang disetujui.");
  }
  if (locales.length > 1) {
    reasons.push("Sesi memiliki bahasa wawancara berbeda dan tidak digabungkan otomatis menjadi satu tren.");
  }

  const comparable =
    scored.length >= 2 &&
    targetKeys.length <= 1 &&
    rubricVersions.length <= 1 &&
    locales.length <= 1;

  return {
    comparable,
    scored_count: scored.length,
    target_count: targetKeys.length,
    rubric_versions: rubricVersions,
    locales,
    reasons,
    reason: reasons[0] ?? null
  };
}

export function evaluateScoreCompatibility(
  scoreTrend: Array<{ overall_score: number | null; rubric_version: string | null }>
) {
  const rubricVersionsUsed = Array.from(
    new Set(
      scoreTrend
        .map((item) => item.rubric_version)
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    )
  ).sort();

  const comparable = rubricVersionsUsed.length <= 1;
  return {
    comparable,
    rubric_versions: rubricVersionsUsed,
    reason: comparable
      ? null
      : "Skor dari versi rubrik berbeda tidak dibandingkan atau dirata-ratakan tanpa pemetaan kompatibilitas yang disetujui."
  };
}

function computeStreak(activityRows: Array<{ activityDate: string }>) {
  let currentStreakDays = 0;
  if (activityRows.length > 0) {
    currentStreakDays = 1;
    for (let i = 1; i < activityRows.length; i += 1) {
      const prev = new Date(`${activityRows[i - 1]?.activityDate}T00:00:00Z`);
      const curr = new Date(`${activityRows[i]?.activityDate}T00:00:00Z`);
      const diff = Math.round((prev.getTime() - curr.getTime()) / (24 * 60 * 60 * 1000));
      if (diff === 1) currentStreakDays += 1;
      else break;
    }
  }
  return currentStreakDays;
}

async function buildProgressSnapshot(userId: string) {
  const [
    routing,
    profileRows,
    targets,
    sessions,
    evaluations,
    reports,
    activityRows,
    learningOverview
  ] = await Promise.all([
    getRoutingState(userId),
    db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1),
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
      .orderBy(desc(interviewReports.createdAt)),
    db
      .select()
      .from(userActivityDays)
      .where(eq(userActivityDays.userId, userId))
      .orderBy(desc(userActivityDays.activityDate)),
    getLearningOverview(userId)
  ]);

  const learningStats = learningOverview.stats;
  const profile = profileRows[0] ?? null;
  const reportBySession = new Map(reports.map((r) => [r.sessionId, r]));
  const evalsBySession = new Map<string, typeof evaluations>();
  for (const ev of evaluations) {
    const list = evalsBySession.get(ev.sessionId) ?? [];
    list.push(ev);
    evalsBySession.set(ev.sessionId, list);
  }

  const history = sessions.map((session) => {
    const storedReport = reportBySession.get(session.id);
    const sessionEvals = evalsBySession.get(session.id) ?? [];
    const latestByTurn = new Map<string, (typeof evaluations)[number]>();
    for (const ev of sessionEvals) {
      if (!latestByTurn.has(ev.turnId)) {
        latestByTurn.set(ev.turnId, ev);
      }
    }
    const latestList = Array.from(latestByTurn.values());
    const aiTurnScores = latestList
      .filter((e) => e.status === "SUFFICIENT" && typeof e.overallScore === "number")
      .map((e) => e.overallScore as number);

    const sessionAvgScore =
      storedReport?.overallScore ??
      (aiTurnScores.length === session.totalQuestions && aiTurnScores.length > 0
        ? roundTo(aiTurnScores.reduce((sum, s) => sum + s, 0) / aiTurnScores.length, 2)
        : null);

    return {
      session_id: session.id,
      interview_target_id: session.interviewTargetId,
      target_role: session.targetRole,
      company_name: session.companyName,
      interview_type: session.interviewType,
      modality: session.modality,
      total_questions: session.totalQuestions,
      status: session.status,
      overall_score: sessionAvgScore,
      rubric_version: session.rubricVersion,
      created_at: session.createdAt.toISOString(),
      completed_at: session.completedAt?.toISOString() ?? null
    };
  });

  const scoreTrend = history
    .filter((h) => h.overall_score !== null)
    .reverse()
    .map((h) => ({
      session_id: h.session_id,
      date: h.completed_at ?? h.created_at,
      overall_score: h.overall_score,
      target_role: h.target_role,
      rubric_version: h.rubric_version
    }));

  const scoreCompatibility = evaluateScoreCompatibility(scoreTrend);
  const currentStreakDays = computeStreak(activityRows);

  return {
    routing,
    profile_summary: {
      user_category: profile?.userCategory ?? null,
      experience_level: profile?.experienceLevel ?? null,
      target_role: profile?.targetRole ?? null,
      preferred_locale: profile?.preferredLocale ?? "id-ID"
    },
    interview_targets: targets.map((t) => ({
      id: t.id,
      target_role: t.targetRole,
      company_name: t.companyName,
      experience_level: t.experienceLevel,
      interview_language: t.interviewLanguage,
      interview_type: t.interviewType,
      is_default: t.isDefault
    })),
    interview_stats: {
      total_sessions: sessions.length,
      completed_sessions: sessions.filter((s) => s.status === "completed").length,
      in_progress_sessions: sessions.filter((s) =>
        ["created", "in_progress", "paused"].includes(s.status)
      ).length,
      total_evaluations: evaluations.length,
      total_reports: reports.length,
      average_score:
        scoreTrend.length > 0 && scoreCompatibility.comparable
          ? roundTo(
              scoreTrend.reduce((sum, item) => sum + (item.overall_score ?? 0), 0) /
                scoreTrend.length,
              2
            )
          : null
    },
    score_compatibility: scoreCompatibility,
    score_trend: scoreTrend,
    interview_history: history,
    recent_sessions: history.slice(0, 5),
    learning_stats: {
      has_active_path: learningStats.has_active_path,
      eligible_for_learning_path: learningStats.eligible_for_learning_path,
      total_modules: learningStats.total_modules,
      passed_modules: learningStats.passed_modules,
      total_attempts: learningStats.total_attempts,
      progress_percent: learningStats.progress_percent
    },
    learning_continue: learningOverview.continue,
    recent_learning_activity: learningOverview.recent_activity,
    private_streak: {
      current_streak_days: currentStreakDays,
      active_days_total: activityRows.length,
      recent_activity_days: activityRows.slice(0, 30).map((row) => ({
        date: row.activityDate,
        activity_count: row.activityCount
      }))
    },
    is_empty_state:
      sessions.length === 0 &&
      targets.length === 0 &&
      learningStats.total_attempts === 0 &&
      !learningStats.has_active_path
  };
}

export const progressRoutes = new Hono<AppEnv>();
progressRoutes.use("/progress", requireAuth, requireOnboardingComplete);
progressRoutes.use("/progress/*", requireAuth, requireOnboardingComplete);
progressRoutes.use("/dashboard", requireAuth, requireOnboardingComplete);

progressRoutes.get("/progress", async (c) => {
  const user = getAuthUser(c);
  const snapshot = await buildProgressSnapshot(user.id);
  return jsonData(c, snapshot);
});

progressRoutes.get("/progress/summary", async (c) => {
  const user = getAuthUser(c);
  const snapshot = await buildProgressSnapshot(user.id);
  return jsonData(c, snapshot);
});

progressRoutes.get("/dashboard", async (c) => {
  const user = getAuthUser(c);
  const snapshot = await buildProgressSnapshot(user.id);
  return jsonData(c, snapshot);
});

progressRoutes.get("/progress/interviews", async (c) => {
  const user = getAuthUser(c);
  const snapshot = await buildProgressSnapshot(user.id);
  return jsonData(c, {
    interview_stats: snapshot.interview_stats,
    score_trend: snapshot.score_trend,
    interview_history: snapshot.interview_history
  });
});

progressRoutes.get("/progress/learning", async (c) => {
  const user = getAuthUser(c);
  const snapshot = await buildProgressSnapshot(user.id);
  return jsonData(c, {
    learning_stats: snapshot.learning_stats,
    learning_continue: snapshot.learning_continue,
    recent_learning_activity: snapshot.recent_learning_activity
  });
});

progressRoutes.get("/progress/activity", async (c) => {
  const user = getAuthUser(c);
  const snapshot = await buildProgressSnapshot(user.id);
  return jsonData(c, {
    private_streak: snapshot.private_streak
  });
});

progressRoutes.get("/progress/tracking", async (c) => {
  const user = getAuthUser(c);
  const rawTargetId = parseQueryParam(c, "target_id");
  const includeAi = parseQueryParam(c, "include_ai") !== "false";

  if (rawTargetId && !UUID_REGEX.test(rawTargetId)) {
    throw new AppError("VALIDATION_ERROR", 422, "Query parameter 'target_id' must be a valid UUID.");
  }

  if (rawTargetId) {
    const [ownedTarget] = await db
      .select({ id: interviewTargets.id })
      .from(interviewTargets)
      .where(and(eq(interviewTargets.id, rawTargetId), eq(interviewTargets.userId, user.id)))
      .limit(1);
    if (!ownedTarget) {
      throw new AppError("TARGET_NOT_FOUND", 404, "Interview target was not found.");
    }
  }

  const [sessions, reports, evaluations] = await Promise.all([
    db
      .select()
      .from(interviewSessions)
      .where(eq(interviewSessions.userId, user.id))
      .orderBy(desc(interviewSessions.createdAt)),
    db
      .select()
      .from(interviewReports)
      .where(eq(interviewReports.userId, user.id)),
    db
      .select()
      .from(turnEvaluations)
      .where(eq(turnEvaluations.userId, user.id))
      .orderBy(desc(turnEvaluations.createdAt))
  ]);

  const filteredSessions = rawTargetId
    ? sessions.filter((s) => s.interviewTargetId === rawTargetId)
    : sessions;

  const reportBySession = new Map(reports.map((r) => [r.sessionId, r]));
  const evalsBySession = new Map<string, typeof evaluations>();
  for (const ev of evaluations) {
    const list = evalsBySession.get(ev.sessionId) ?? [];
    list.push(ev);
    evalsBySession.set(ev.sessionId, list);
  }

  // Strictly include ONLY completed sessions with valid final evidence (exclude pending/in_progress/cancelled/failed/insufficient).
  const chronologicalCompleted = filteredSessions
    .filter((s) => s.status === "completed")
    .slice()
    .reverse()
    .map((session) => {
      const rep = reportBySession.get(session.id);
      const sessionEvals = evalsBySession.get(session.id) ?? [];
      const latestByTurn = new Map<string, (typeof evaluations)[number]>();
      for (const ev of sessionEvals) {
        if (!latestByTurn.has(ev.turnId)) latestByTurn.set(ev.turnId, ev);
      }
      const sufficientEvals = Array.from(latestByTurn.values()).filter(
        (e) => e.status === "SUFFICIENT" && typeof e.overallScore === "number"
      );

      const overallScore =
        rep && rep.status === "completed" && typeof rep.overallScore === "number"
          ? rep.overallScore
          : sufficientEvals.length > 0 && sufficientEvals.length === session.totalQuestions
            ? roundTo(
                sufficientEvals.reduce((sum, e) => sum + (e.overallScore ?? 0), 0) /
                  sufficientEvals.length,
                2
              )
            : null;

      const dimensionScores: Record<string, number> = {};
      if (rep && Object.keys(rep.dimensionScoresJson).length > 0) {
        for (const [k, v] of Object.entries(rep.dimensionScoresJson)) {
          if (typeof v === "number") {
            const low = k.trim().toLowerCase();
            dimensionScores[low === "clarity" ? "communication_clarity" : low] = v;
          }
        }
      } else {
        const acc: Record<string, { sum: number; count: number }> = {};
        for (const ev of sufficientEvals) {
          for (const [k, res] of Object.entries(ev.dimensionResultsJson)) {
            if (typeof res.level === "number") {
              const maxScore = res.max_score > 0 ? res.max_score : 100;
              const pct = maxScore === 100 ? res.level : (res.level / maxScore) * 100;
              const low = k.trim().toLowerCase();
              const normKey = low === "clarity" ? "communication_clarity" : low;
              const bucket = acc[normKey] ?? { sum: 0, count: 0 };
              bucket.sum += pct;
              bucket.count += 1;
              acc[normKey] = bucket;
            }
          }
        }
        for (const [k, bucket] of Object.entries(acc)) {
          dimensionScores[k] = roundTo(bucket.sum / bucket.count, 2);
        }
      }

      return {
        session_id: session.id,
        interview_target_id: session.interviewTargetId,
        target_role: session.targetRole,
        rubric_version: rep?.rubricVersion ?? session.rubricVersion ?? null,
        locale: session.locale,
        recorded_at: (session.completedAt ?? session.createdAt).toISOString(),
        overall_score: overallScore,
        dimension_scores: dimensionScores,
        evaluation_status: overallScore !== null ? "SCORED" : "INSUFFICIENT_EVIDENCE"
      };
    });

  const validScoredRecords = chronologicalCompleted.filter((r) => r.overall_score !== null);
  const compatibility = evaluateTrackingCompatibility(chronologicalCompleted);

  const officialMetrics = {
    total_sessions_considered: filteredSessions.length,
    completed_sessions: chronologicalCompleted.length,
    valid_scored_sessions: validScoredRecords.length,
    insufficient_or_unscored_completed_sessions:
      chronologicalCompleted.length - validScoredRecords.length,
    average_score:
      compatibility.comparable && validScoredRecords.length > 0
        ? roundTo(
            validScoredRecords.reduce((s, r) => s + (r.overall_score ?? 0), 0) /
              validScoredRecords.length,
            2
          )
        : null,
    latest_score:
      validScoredRecords.length > 0
        ? validScoredRecords[validScoredRecords.length - 1]!.overall_score
        : null
  };

  if (validScoredRecords.length === 0) {
    return jsonData(c, {
      status: "empty" as const,
      target_id: rawTargetId ?? null,
      learning_progress_separate: true as const,
      compatibility,
      official_metrics: officialMetrics,
      individual_sessions: chronologicalCompleted,
      ai_tracking: null,
      ai_tracking_error: null
    });
  }

  if (!compatibility.comparable) {
    const status =
      validScoredRecords.length < 2
        ? ("insufficient_data" as const)
        : ("incompatible_history" as const);
    return jsonData(c, {
      status,
      target_id: rawTargetId ?? null,
      learning_progress_separate: true as const,
      compatibility,
      official_metrics: officialMetrics,
      individual_sessions: chronologicalCompleted,
      ai_tracking: null,
      ai_tracking_error: null
    });
  }

  if (!includeAi) {
    return jsonData(c, {
      status: "ready" as const,
      target_id: rawTargetId ?? null,
      learning_progress_separate: true as const,
      compatibility,
      official_metrics: officialMetrics,
      individual_sessions: chronologicalCompleted,
      ai_tracking: null,
      ai_tracking_error: null
    });
  }

  const targetRole = validScoredRecords[validScoredRecords.length - 1]!.target_role;
  const aiLanguage = mapBeLocaleToAiLanguage(compatibility.locales[0] ?? "id-ID");

  try {
    const aiTracking = await analyzeTrackingWithAi(
      {
        request_id: c.get("requestId"),
        user_id: user.id,
        target_role: targetRole,
        language: aiLanguage,
        records: validScoredRecords.map((r) => ({
          record_id: r.session_id,
          record_type: "interview_session",
          recorded_at: r.recorded_at,
          overall_score: r.overall_score,
          dimension_scores: r.dimension_scores,
          evaluation_status: r.evaluation_status,
          mistake_codes: []
        }))
      },
      {
        requestId: c.get("requestId"),
        idempotencyKey: `tracking:${user.id}:${rawTargetId ?? "all"}:${validScoredRecords
          .map((r) => r.session_id)
          .join(",")}`
      }
    );

    return jsonData(c, {
      status: "ready" as const,
      target_id: rawTargetId ?? null,
      learning_progress_separate: true as const,
      compatibility,
      official_metrics: officialMetrics,
      individual_sessions: chronologicalCompleted,
      ai_tracking: aiTracking,
      ai_tracking_error: null
    });
  } catch (error) {
    const code =
      error instanceof AiServiceError ? error.code : "AI_TRACKING_UNAVAILABLE";
    return jsonData(c, {
      status: "partial" as const,
      target_id: rawTargetId ?? null,
      learning_progress_separate: true as const,
      compatibility,
      official_metrics: officialMetrics,
      individual_sessions: chronologicalCompleted,
      ai_tracking: null,
      ai_tracking_error: {
        code,
        message:
          "Ringkasan analisis AI belum tersedia sementara. Data historis dan skor resmi Anda tetap tampil utuh.",
        retryable: true
      }
    });
  }
});

export default progressRoutes;
