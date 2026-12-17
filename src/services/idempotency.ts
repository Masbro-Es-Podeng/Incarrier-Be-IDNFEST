import { and, eq } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { idempotencyRecords } from "../db/schema/governance.js";
import { hashObject } from "../lib/crypto.js";
import { AppError } from "../lib/errors.js";

export type IdempotencyCheckResult =
  | { hit: false; requestHash: string }
  | {
      hit: true;
      requestHash: string;
      record: typeof idempotencyRecords.$inferSelect;
    };

export async function checkIdempotency(
  params: {
    userId: string;
    scope: string;
    idempotencyKey: string;
    payload: unknown;
  },
  client: DbClient = db
): Promise<IdempotencyCheckResult> {
  const requestHash = hashObject(params.payload);
  const [existing] = await client
    .select()
    .from(idempotencyRecords)
    .where(
      and(
        eq(idempotencyRecords.userId, params.userId),
        eq(idempotencyRecords.scope, params.scope),
        eq(idempotencyRecords.idempotencyKey, params.idempotencyKey)
      )
    )
    .limit(1);

  if (!existing) {
    return { hit: false, requestHash };
  }

  if (existing.requestHash !== requestHash) {
    throw new AppError(
      "IDEMPOTENCY_CONFLICT",
      409,
      "This Idempotency-Key was already used with a different request payload."
    );
  }

  return { hit: true, requestHash, record: existing };
}

export async function saveIdempotencyRecord(
  params: {
    userId: string;
    scope: string;
    idempotencyKey: string;
    requestHash: string;
    resourceType: string;
    resourceId: string;
    responseStatus: number;
  },
  client: DbClient = db
): Promise<void> {
  await client
    .insert(idempotencyRecords)
    .values({
      userId: params.userId,
      scope: params.scope,
      idempotencyKey: params.idempotencyKey,
      requestHash: params.requestHash,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      responseStatus: params.responseStatus
    })
    .onConflictDoNothing();
}
