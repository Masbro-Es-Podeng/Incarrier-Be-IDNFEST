import { Hono } from "hono";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import { user as userTable } from "../../db/schema/auth.js";
import {
  careerRecommendationRuns,
  careerRecommendations,
  userCareerPreferences,
  userTargetCareers
} from "../../db/schema/career.js";
import {
  interviewSessions,
  interviewTurnAttempts,
  interviewTurns,
  turnEvaluations
} from "../../db/schema/interview.js";
import { userLearningBookmarks } from "../../db/schema/learning.js";
import {
  personalizationSnapshots,
  preparationRuns,
  preparationSteps
} from "../../db/schema/preparation.js";
import {
  userActivityDays,
  userConsents,
  userProfiles,
  userSettings
} from "../../db/schema/profile.js";
import { riasecAttempts } from "../../db/schema/riasec.js";
import {
  roadmapItems,
  roadmapPlans,
  userSkillEvidence,
  userSkillProgress
} from "../../db/schema/skills.js";
import { AppError } from "../../lib/errors.js";
import { getAuthUser, jsonData, parseUuidParam } from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { writeAuditLog } from "../../services/audit.js";
import type { AppEnv } from "../../types/app.js";

export const privacyRoutes = new Hono<AppEnv>();
privacyRoutes.use("*", requireAuth);

privacyRoutes.get("/privacy/export", async (c) => {
  const authUser = getAuthUser(c);

  const [
    accountRows,
    profileRows,
    settingsRows,
    consents,
    riasec,
    careerPrefs,
    targetCareers,
    recRuns,
    recs,
    skillProgress,
    skillEvidence,
    roadmaps,
    roadmapItemRows,
    bookmarks,
    prepRuns,
    prepSteps,
    persSnapshots,
    sessions,
    attempts,
    evaluations,
    activityDays
  ] = await Promise.all([
    db
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
        emailVerified: userTable.emailVerified,
        role: userTable.role,
        createdAt: userTable.createdAt
      })
      .from(userTable)
      .where(eq(userTable.id, authUser.id))
      .limit(1),
    db.select().from(userProfiles).where(eq(userProfiles.userId, authUser.id)),
    db.select().from(userSettings).where(eq(userSettings.userId, authUser.id)),
    db.select().from(userConsents).where(eq(userConsents.userId, authUser.id)),
    db
      .select()
      .from(riasecAttempts)
      .where(eq(riasecAttempts.userId, authUser.id))
      .orderBy(desc(riasecAttempts.startedAt)),
    db
      .select()
      .from(userCareerPreferences)
      .where(eq(userCareerPreferences.userId, authUser.id)),
    db
      .select()
      .from(userTargetCareers)
      .where(eq(userTargetCareers.userId, authUser.id)),
    db
      .select()
      .from(careerRecommendationRuns)
      .where(eq(careerRecommendationRuns.userId, authUser.id)),
    db
      .select()
      .from(careerRecommendations)
      .where(eq(careerRecommendations.userId, authUser.id)),
    db
      .select()
      .from(userSkillProgress)
      .where(eq(userSkillProgress.userId, authUser.id)),
    db
      .select()
      .from(userSkillEvidence)
      .where(eq(userSkillEvidence.userId, authUser.id)),
    db.select().from(roadmapPlans).where(eq(roadmapPlans.userId, authUser.id)),
    db.select().from(roadmapItems).where(eq(roadmapItems.userId, authUser.id)),
    db
      .select()
      .from(userLearningBookmarks)
      .where(eq(userLearningBookmarks.userId, authUser.id)),
    db
      .select()
      .from(preparationRuns)
      .where(eq(preparationRuns.userId, authUser.id)),
    db
      .select()
      .from(preparationSteps)
      .where(eq(preparationSteps.userId, authUser.id)),
    db
      .select()
      .from(personalizationSnapshots)
      .where(eq(personalizationSnapshots.userId, authUser.id)),
    db
      .select()
      .from(interviewSessions)
      .where(eq(interviewSessions.userId, authUser.id)),
    db
      .select()
      .from(interviewTurnAttempts)
      .where(eq(interviewTurnAttempts.userId, authUser.id)),
    db
      .select()
      .from(turnEvaluations)
      .where(eq(turnEvaluations.userId, authUser.id)),
    db
      .select()
      .from(userActivityDays)
      .where(eq(userActivityDays.userId, authUser.id))
  ]);

  const turns =
    sessions.length > 0
      ? await Promise.all(
          sessions.map((s) =>
            db.select().from(interviewTurns).where(eq(interviewTurns.sessionId, s.id))
          )
        ).then((lists) => lists.flat())
      : [];

  await writeAuditLog({
    actorUserId: authUser.id,
    actorRole: authUser.role,
    action: "privacy.data_exported",
    entityType: "user",
    entityId: authUser.id,
    requestId: c.get("requestId")
  });

  return jsonData(c, {
    exported_at: new Date().toISOString(),
    export_format: "json",
    account: accountRows[0] ?? null,
    profile: profileRows[0] ?? null,
    settings: settingsRows[0] ?? null,
    consents,
    riasec_attempts: riasec,
    career_preferences: careerPrefs[0] ?? null,
    target_careers: targetCareers,
    career_recommendation_runs: recRuns,
    career_recommendations: recs,
    skill_progress: skillProgress,
    skill_evidence: skillEvidence,
    roadmap_plans: roadmaps,
    roadmap_items: roadmapItemRows,
    learning_bookmarks: bookmarks,
    preparation_runs: prepRuns,
    preparation_steps: prepSteps,
    personalization_snapshots: persSnapshots,
    interview_sessions: sessions,
    interview_turns: turns,
    interview_turn_attempts: attempts,
    turn_evaluations: evaluations,
    activity_days: activityDays
  });
});

privacyRoutes.delete("/interview/sessions/:id", async (c) => {
  const authUser = getAuthUser(c);
  const sessionId = parseUuidParam(c.req.param("id"), "id");

  const [existing] = await db
    .select({ id: interviewSessions.id })
    .from(interviewSessions)
    .where(
      and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, authUser.id))
    )
    .limit(1);

  if (!existing) {
    throw new AppError("SESSION_NOT_FOUND", 404, "Interview session was not found.");
  }

  await db
    .delete(interviewSessions)
    .where(
      and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, authUser.id))
    );

  await writeAuditLog({
    actorUserId: authUser.id,
    actorRole: authUser.role,
    action: "privacy.interview_session_deleted",
    entityType: "interview_session",
    entityId: sessionId,
    requestId: c.get("requestId")
  });

  return jsonData(c, {
    deleted: true,
    session_id: sessionId,
    deleted_at: new Date().toISOString()
  });
});

privacyRoutes.delete("/account", async (c) => {
  const authUser = getAuthUser(c);

  await writeAuditLog({
    actorUserId: authUser.id,
    actorRole: authUser.role,
    action: "privacy.account_deleted",
    entityType: "user",
    entityId: authUser.id,
    metadata: { note: "Account and cascading personal data deleted per user request." },
    requestId: c.get("requestId")
  });

  await db.delete(userTable).where(eq(userTable.id, authUser.id));

  return jsonData(c, {
    deleted: true,
    account_id: authUser.id,
    deleted_at: new Date().toISOString(),
    backup_retention_note:
      "Data akun aktif telah dihapus dari database utama. Kebijakan retensi backup mengikuti keputusan OD-11."
  });
});

export default privacyRoutes;
