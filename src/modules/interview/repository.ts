import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db, type DbClient } from "../../db/client.js";
import { modelManifests, rubricVersions } from "../../db/schema/governance.js";
import {
  interviewReports,
  interviewSessions,
  interviewTargets,
  interviewTurnAttempts,
  interviewTurns,
  questionBank,
  turnEvaluations
} from "../../db/schema/interview.js";
import { userProfiles } from "../../db/schema/profile.js";

export type SessionRow = typeof interviewSessions.$inferSelect;
export type TurnRow = typeof interviewTurns.$inferSelect;
export type AttemptRow = typeof interviewTurnAttempts.$inferSelect;
export type EvaluationRow = typeof turnEvaluations.$inferSelect;
export type ReportRow = typeof interviewReports.$inferSelect;
export type QuestionRow = typeof questionBank.$inferSelect;

export async function listSessionsByUser(
  userId: string,
  options: { status?: SessionRow["status"]; limit: number; offset: number },
  client: DbClient = db
): Promise<SessionRow[]> {
  const conditions = [eq(interviewSessions.userId, userId)];
  if (options.status) {
    conditions.push(eq(interviewSessions.status, options.status));
  }
  return client
    .select()
    .from(interviewSessions)
    .where(and(...conditions))
    .orderBy(desc(interviewSessions.createdAt))
    .limit(options.limit)
    .offset(options.offset);
}

export async function findActiveSessionForUser(
  userId: string,
  client: DbClient = db
): Promise<SessionRow | undefined> {
  const [row] = await client
    .select()
    .from(interviewSessions)
    .where(
      and(
        eq(interviewSessions.userId, userId),
        inArray(interviewSessions.status, ["created", "in_progress", "paused"])
      )
    )
    .orderBy(desc(interviewSessions.lastActivityAt))
    .limit(1);
  return row;
}

export async function findSessionByIdForUser(
  userId: string,
  sessionId: string,
  client: DbClient = db
): Promise<SessionRow | undefined> {
  const [row] = await client
    .select()
    .from(interviewSessions)
    .where(and(eq(interviewSessions.id, sessionId), eq(interviewSessions.userId, userId)))
    .limit(1);
  return row;
}

export async function findTargetForUser(
  userId: string,
  targetId: string,
  client: DbClient = db
) {
  const [row] = await client
    .select()
    .from(interviewTargets)
    .where(and(eq(interviewTargets.id, targetId), eq(interviewTargets.userId, userId)))
    .limit(1);
  return row;
}

export async function findUserProfile(userId: string, client: DbClient = db) {
  const [row] = await client
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);
  return row;
}

export async function listPublishedQuestions(
  locale: string,
  client: DbClient = db
): Promise<QuestionRow[]> {
  return client
    .select()
    .from(questionBank)
    .where(and(eq(questionBank.locale, locale), eq(questionBank.lifecycleStatus, "published")))
    .orderBy(asc(questionBank.questionCode));
}

export async function listTurnsBySession(
  sessionId: string,
  client: DbClient = db
): Promise<TurnRow[]> {
  return client
    .select()
    .from(interviewTurns)
    .where(eq(interviewTurns.sessionId, sessionId))
    .orderBy(asc(interviewTurns.turnOrder));
}

export async function findTurnByIdForSession(
  sessionId: string,
  turnId: string,
  client: DbClient = db
): Promise<TurnRow | undefined> {
  const [row] = await client
    .select()
    .from(interviewTurns)
    .where(and(eq(interviewTurns.id, turnId), eq(interviewTurns.sessionId, sessionId)))
    .limit(1);
  return row;
}

export async function listAttemptsBySessionForUser(
  sessionId: string,
  userId: string,
  client: DbClient = db
): Promise<AttemptRow[]> {
  return client
    .select()
    .from(interviewTurnAttempts)
    .where(
      and(eq(interviewTurnAttempts.sessionId, sessionId), eq(interviewTurnAttempts.userId, userId))
    )
    .orderBy(asc(interviewTurnAttempts.attemptNumber));
}

export async function findAttemptByIdForUser(
  attemptId: string,
  userId: string,
  client: DbClient = db
): Promise<AttemptRow | undefined> {
  const [row] = await client
    .select()
    .from(interviewTurnAttempts)
    .where(and(eq(interviewTurnAttempts.id, attemptId), eq(interviewTurnAttempts.userId, userId)))
    .limit(1);
  return row;
}

export async function listEvaluationsBySessionForUser(
  sessionId: string,
  userId: string,
  client: DbClient = db
): Promise<EvaluationRow[]> {
  return client
    .select()
    .from(turnEvaluations)
    .where(and(eq(turnEvaluations.sessionId, sessionId), eq(turnEvaluations.userId, userId)))
    .orderBy(asc(turnEvaluations.evaluationNumber));
}

export async function listEvaluationsByAttemptForUser(
  attemptId: string,
  userId: string,
  client: DbClient = db
): Promise<EvaluationRow[]> {
  return client
    .select()
    .from(turnEvaluations)
    .where(and(eq(turnEvaluations.attemptId, attemptId), eq(turnEvaluations.userId, userId)))
    .orderBy(asc(turnEvaluations.evaluationNumber));
}

export async function findOptionalActiveRubricVersion(
  isProduction: boolean,
  client: DbClient = db
): Promise<string | null> {
  const eligibleStatuses = isProduction
    ? (["approved"] as const)
    : (["test_fixture", "approved", "pending_approval"] as const);
  const rows = await client
    .select()
    .from(rubricVersions)
    .where(inArray(rubricVersions.status, [...eligibleStatuses]));

  const preference = isProduction ? ["approved"] : ["test_fixture", "approved", "pending_approval"];
  rows.sort((a, b) => preference.indexOf(a.status) - preference.indexOf(b.status));
  const selected = rows.find((r) => r.scoringEnabled) ?? rows[0];
  return selected?.version ?? null;
}

export async function findActiveModelManifestVersion(
  isProduction: boolean,
  client: DbClient = db
): Promise<string> {
  const eligibleStatuses = isProduction
    ? (["approved"] as const)
    : (["test_fixture", "approved", "pending_approval"] as const);
  const rows = await client
    .select()
    .from(modelManifests)
    .where(
      and(
        eq(modelManifests.artifactType, "evidence_extraction"),
        inArray(modelManifests.approvalStatus, [...eligibleStatuses])
      )
    );
  const preference = isProduction ? ["approved"] : ["test_fixture", "approved", "pending_approval"];
  rows.sort((a, b) => preference.indexOf(a.approvalStatus) - preference.indexOf(b.approvalStatus));
  return rows[0]?.manifestVersion ?? "ai-service-unpinned";
}

export async function findReportBySessionForUser(
  sessionId: string,
  userId: string,
  client: DbClient = db
): Promise<ReportRow | undefined> {
  const [row] = await client
    .select()
    .from(interviewReports)
    .where(and(eq(interviewReports.sessionId, sessionId), eq(interviewReports.userId, userId)))
    .limit(1);
  return row;
}
