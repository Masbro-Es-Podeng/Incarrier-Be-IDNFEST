import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import {
  interviewReports,
  interviewSessions,
  interviewTargets,
  turnEvaluations
} from "../../db/schema/interview.js";
import {
  userLearningBookmarks,
  userLessonProgress
} from "../../db/schema/learning.js";
import { userActivityDays, userProfiles } from "../../db/schema/profile.js";
import { getAuthUser, jsonData } from "../../lib/http.js";
import { roundTo } from "../../lib/math.js";
import { requireAuth } from "../../middleware/auth.js";
import { getLearningOverview } from "../learning/service.js";
import { getRoutingState } from "../../services/routing-state.js";
import type { AppEnv } from "../../types/app.js";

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
    bookmarkRows,
    lessonProgressRows,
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
    db
      .select({
        isBookmarked: userLearningBookmarks.isBookmarked,
        isCompleted: userLearningBookmarks.isCompleted
      })
      .from(userLearningBookmarks)
      .where(eq(userLearningBookmarks.userId, userId)),
    db
      .select({
        isCompleted: userLessonProgress.isCompleted,
        progressPercent: userLessonProgress.progressPercent
      })
      .from(userLessonProgress)
      .where(eq(userLessonProgress.userId, userId)),
    getLearningOverview(userId)
  ]);

  const resourcesBookmarkedCount = bookmarkRows.filter((b) => b.isBookmarked).length;
  const resourcesCompletedCount = bookmarkRows.filter((b) => b.isCompleted).length;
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
      target_role: h.target_role
    }));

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
        scoreTrend.length > 0
          ? roundTo(
              scoreTrend.reduce((sum, item) => sum + (item.overall_score ?? 0), 0) /
                scoreTrend.length,
              2
            )
          : null
    },
    score_trend: scoreTrend,
    interview_history: history,
    recent_sessions: history.slice(0, 5),
    learning_stats: {
      total_worlds: learningStats.total_worlds,
      total_lessons: learningStats.total_lessons,
      total_activities: learningStats.total_activities,
      lessons_completed: learningStats.lessons_completed,
      lessons_in_progress: learningStats.lessons_in_progress,
      lessons_not_started: learningStats.lessons_not_started,
      worlds_completed: learningStats.worlds_completed,
      progress_percent: learningStats.progress_percent,
      total_runs: learningStats.total_runs,
      resources_bookmarked: resourcesBookmarkedCount,
      resources_completed: resourcesCompletedCount,
      // Keep aliases for backward compatibility with older clients
      available_units: learningStats.total_worlds,
      available_lessons: learningStats.total_lessons,
      bookmarked: resourcesBookmarkedCount,
      completed: resourcesCompletedCount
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
      learningStats.total_runs === 0 &&
      lessonProgressRows.length === 0 &&
      bookmarkRows.length === 0
  };
}

export const progressRoutes = new Hono<AppEnv>();
progressRoutes.use("*", requireAuth);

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
    learning_stats: snapshot.learning_stats
  });
});

progressRoutes.get("/progress/activity", async (c) => {
  const user = getAuthUser(c);
  const snapshot = await buildProgressSnapshot(user.id);
  return jsonData(c, {
    private_streak: snapshot.private_streak
  });
});

export default progressRoutes;
