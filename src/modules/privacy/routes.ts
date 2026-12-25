import { Hono } from "hono";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "../../db/client.js";
import { user as userTable } from "../../db/schema/auth.js";
import {
  interviewReports,
  interviewSessions,
  interviewTargets,
  interviewTurnAttempts,
  interviewTurns,
  turnEvaluations
} from "../../db/schema/interview.js";
import { learningPathModuleAttempts, learningPaths } from "../../db/schema/learning.js";
import {
  userActivityDays,
  userConsents,
  userProfiles,
  userSettings
} from "../../db/schema/profile.js";
import { AppError } from "../../lib/errors.js";
import { getAuthUser, jsonData, parseUuidParam } from "../../lib/http.js";
import { requireAuth } from "../../middleware/auth.js";
import { writeAuditLog } from "../../services/audit.js";
import type { AppEnv } from "../../types/app.js";

export const privacyRoutes = new Hono<AppEnv>();
privacyRoutes.use("/privacy", requireAuth);
privacyRoutes.use("/privacy/*", requireAuth);
privacyRoutes.use("/account", requireAuth);
privacyRoutes.use("/interview/sessions/:id", async (c, next) => {
  if (c.req.method === "DELETE") {
    return requireAuth(c, next);
  }
  await next();
});

privacyRoutes.get("/privacy", (c) => {
  return jsonData(c, {
    product: "INKARIER",
    data_storage_policy: {
      raw_audio_stored: false,
      raw_video_stored: false,
      transcripts_redacted_in_logs: true,
      cross_account_access: false
    },
    controls: {
      export_endpoint: "/api/v1/privacy/export",
      delete_session_endpoint: "/api/v1/interview/sessions/:id",
      delete_account_endpoint: "/api/v1/account",
      consent_endpoint: "/api/v1/consents"
    },
    backup_retention_note:
      "Penghapusan akun menghapus data aktif secara langsung dari database utama. Kebijakan retensi backup mengikuti kebijakan operasional sistem."
  });
});

privacyRoutes.get("/privacy/export", async (c) => {
  const authUser = getAuthUser(c);

  const [
    accountRows,
    profileRows,
    settingsRows,
    consents,
    targets,
    sessions,
    attempts,
    evaluations,
    reports,
    paths,
    learningAttempts,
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
      .from(interviewTargets)
      .where(eq(interviewTargets.userId, authUser.id))
      .orderBy(desc(interviewTargets.createdAt)),
    db
      .select()
      .from(interviewSessions)
      .where(eq(interviewSessions.userId, authUser.id))
      .orderBy(desc(interviewSessions.createdAt)),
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
      .from(interviewReports)
      .where(eq(interviewReports.userId, authUser.id)),
    db
      .select({
        id: learningPaths.id,
        aiPathId: learningPaths.aiPathId,
        status: learningPaths.status,
        targetRole: learningPaths.targetRole,
        experienceLevel: learningPaths.experienceLevel,
        locale: learningPaths.locale,
        summary: learningPaths.summary,
        focusDimensionsJson: learningPaths.focusDimensionsJson,
        estimatedTotalMinutes: learningPaths.estimatedTotalMinutes,
        source: learningPaths.source,
        createdAt: learningPaths.createdAt
      })
      .from(learningPaths)
      .where(eq(learningPaths.userId, authUser.id))
      .orderBy(desc(learningPaths.createdAt)),
    db
      .select()
      .from(learningPathModuleAttempts)
      .where(eq(learningPathModuleAttempts.userId, authUser.id))
      .orderBy(asc(learningPathModuleAttempts.createdAt)),
    db
      .select()
      .from(userActivityDays)
      .where(eq(userActivityDays.userId, authUser.id))
  ]);

  const sessionIds = sessions.map((s) => s.id);
  const turns =
    sessionIds.length > 0
      ? await db
          .select()
          .from(interviewTurns)
          .where(inArray(interviewTurns.sessionId, sessionIds))
          .orderBy(asc(interviewTurns.turnOrder))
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
    interview_targets: targets,
    interview_sessions: sessions,
    interview_turns: turns,
    interview_turn_attempts: attempts,
    turn_evaluations: evaluations,
    interview_reports: reports,
    learning_paths: paths,
    learning_path_module_attempts: learningAttempts,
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

  await db.transaction(async (tx) => {
    await tx.delete(userTable).where(eq(userTable.id, authUser.id));
    await writeAuditLog(
      {
        actorUserId: null,
        actorRole: authUser.role,
        action: "privacy.account_deleted",
        entityType: "user",
        entityId: authUser.id,
        metadata: { note: "Account and cascading personal data deleted per user request." },
        requestId: c.get("requestId")
      },
      tx
    );
  });

  return jsonData(c, {
    deleted: true,
    account_id: authUser.id,
    deleted_at: new Date().toISOString(),
    backup_retention_note:
      "Data akun aktif telah dihapus dari database utama. Kebijakan retensi backup mengikuti kebijakan operasional sistem."
  });
});

export default privacyRoutes;
