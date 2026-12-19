import { and, desc, eq } from "drizzle-orm";
import { db, type DbClient } from "../../db/client.js";
import { interviewTargets } from "../../db/schema/interview.js";

export type InterviewTargetRow = typeof interviewTargets.$inferSelect;
export type InterviewTargetInsert = typeof interviewTargets.$inferInsert;

export async function listTargetsByUser(
  userId: string,
  client: DbClient = db
): Promise<InterviewTargetRow[]> {
  return client
    .select()
    .from(interviewTargets)
    .where(eq(interviewTargets.userId, userId))
    .orderBy(desc(interviewTargets.isDefault), desc(interviewTargets.updatedAt));
}

export async function findTargetByIdForUser(
  userId: string,
  targetId: string,
  client: DbClient = db
): Promise<InterviewTargetRow | undefined> {
  const [row] = await client
    .select()
    .from(interviewTargets)
    .where(and(eq(interviewTargets.id, targetId), eq(interviewTargets.userId, userId)))
    .limit(1);
  return row;
}

export async function clearDefaultTargetsForUser(
  userId: string,
  client: DbClient = db
): Promise<void> {
  await client
    .update(interviewTargets)
    .set({ isDefault: false, updatedAt: new Date() })
    .where(and(eq(interviewTargets.userId, userId), eq(interviewTargets.isDefault, true)));
}

export async function insertTarget(
  values: InterviewTargetInsert,
  client: DbClient = db
): Promise<InterviewTargetRow> {
  const [row] = await client.insert(interviewTargets).values(values).returning();
  if (!row) throw new Error("Failed to create interview target.");
  return row;
}

export async function updateTargetByIdForUser(
  userId: string,
  targetId: string,
  patch: Partial<InterviewTargetInsert>,
  client: DbClient = db
): Promise<InterviewTargetRow | undefined> {
  const [row] = await client
    .update(interviewTargets)
    .set(patch)
    .where(and(eq(interviewTargets.id, targetId), eq(interviewTargets.userId, userId)))
    .returning();
  return row;
}

export async function deleteTargetByIdForUser(
  userId: string,
  targetId: string,
  client: DbClient = db
): Promise<boolean> {
  const [deleted] = await client
    .delete(interviewTargets)
    .where(and(eq(interviewTargets.id, targetId), eq(interviewTargets.userId, userId)))
    .returning({ id: interviewTargets.id });
  return Boolean(deleted);
}
