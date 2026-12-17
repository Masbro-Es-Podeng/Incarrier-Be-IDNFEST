import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import { interviewSessions, turnEvaluations } from "../../db/schema/interview.js";
import { userLearningBookmarks } from "../../db/schema/learning.js";
import { userActivityDays } from "../../db/schema/profile.js";
import { userSkillProgress } from "../../db/schema/skills.js";
import { getAuthUser, jsonData } from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { roundTo } from "../riasec/scorer.js";
import type { AppEnv } from "../../types/app.js";

export const progressRoutes = new Hono<AppEnv>();
progressRoutes.use("*", requireAuth);

progressRoutes.get("/progress", async (c) => {
  const user = getAuthUser(c);

  const [sessions, evaluations, activityRows, skillRows, bookmarkRows] = await Promise.all([
    db
      .select()
      .from(interviewSessions)
      .where(eq(interviewSessions.userId, user.id))
      .orderBy(desc(interviewSessions.createdAt)),
    db
      .select()
      .from(turnEvaluations)
      .where(eq(turnEvaluations.userId, user.id))
      .orderBy(desc(turnEvaluations.createdAt)),
    db
      .select()
      .from(userActivityDays)
      .where(eq(userActivityDays.userId, user.id))
      .orderBy(desc(userActivityDays.activityDate)),
    db
      .select({ status: userSkillProgress.status })
      .from(userSkillProgress)
      .where(eq(userSkillProgress.userId, user.id)),
    db
      .select({
        isBookmarked: userLearningBookmarks.isBookmarked,
        isCompleted: userLearningBookmarks.isCompleted
      })
      .from(userLearningBookmarks)
      .where(eq(userLearningBookmarks.userId, user.id))
  ]);

  // Group latest evaluation per turn per session
  const evalsBySession = new Map<string, typeof evaluations>();
  for (const ev of evaluations) {
    const list = evalsBySession.get(ev.sessionId) ?? [];
    list.push(ev);
    evalsBySession.set(ev.sessionId, list);
  }

  const history = sessions.map((session) => {
    const sessionEvals = evalsBySession.get(session.id) ?? [];
    // Keep latest evaluation per turnId
    const latestByTurn = new Map<string, (typeof evaluations)[number]>();
    for (const ev of sessionEvals) {
      if (!latestByTurn.has(ev.turnId)) {
        latestByTurn.set(ev.turnId, ev);
      }
    }
    const latestList = Array.from(latestByTurn.values());
    const sufficientScores = latestList
      .filter((e) => e.status === "SUFFICIENT" && typeof e.overallScore === "number")
      .map((e) => e.overallScore as number);

    const sessionAvgScore =
      sufficientScores.length === session.totalQuestions && sufficientScores.length > 0
        ? roundTo(
            sufficientScores.reduce((sum, s) => sum + s, 0) / sufficientScores.length,
            2
          )
        : null;

    return {
      session_id: session.id,
      career_slug: session.careerSlug,
      target_role: session.targetRole,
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

  // Compute private streak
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

  return jsonData(c, {
    interview_stats: {
      total_sessions: sessions.length,
      completed_sessions: sessions.filter((s) => s.status === "completed").length,
      total_evaluations: evaluations.length,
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
    private_streak: {
      current_streak_days: currentStreakDays,
      active_days_total: activityRows.length,
      recent_activity_days: activityRows.slice(0, 30).map((row) => ({
        date: row.activityDate,
        activity_count: row.activityCount
      }))
    },
    skill_stats: {
      tracked: skillRows.length,
      todo: skillRows.filter((s) => s.status === "todo").length,
      learning: skillRows.filter((s) => s.status === "learning").length,
      done: skillRows.filter((s) => s.status === "done").length
    },
    learning_stats: {
      bookmarked: bookmarkRows.filter((b) => b.isBookmarked).length,
      completed: bookmarkRows.filter((b) => b.isCompleted).length
    }
  });
});

export default progressRoutes;
