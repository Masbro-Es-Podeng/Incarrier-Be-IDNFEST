import { Hono } from "hono";
import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import { userConsents } from "../../db/schema/profile.js";
import { getAuthUser, jsonData, parseJsonBody } from "../../lib/http.js";
import { AppError } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { writeAuditLog } from "../../services/audit.js";
import { recordActivity } from "../../services/activity.js";
import type { AppEnv } from "../../types/app.js";

export const consentTypeSchema = z.enum([
  "microphone",
  "camera",
  "analytics",
  "research",
  "audio_storage"
]);

const consentCreateSchema = z
  .object({
    consent_type: consentTypeSchema,
    granted: z.boolean(),
    policy_version: z.string().trim().min(1).max(40).default("v1"),
    source: z.string().trim().min(1).max(60).default("user")
  })
  .strict();

type ConsentRow = typeof userConsents.$inferSelect;

function formatConsent(row: ConsentRow) {
  return {
    id: row.id,
    consent_type: row.consentType,
    granted: row.granted,
    policy_version: row.policyVersion,
    source: row.source,
    active: row.revokedAt === null,
    granted_at: row.grantedAt.toISOString(),
    revoked_at: row.revokedAt?.toISOString() ?? null,
    created_at: row.createdAt.toISOString()
  };
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const consentRoutes = new Hono<AppEnv>();
consentRoutes.use("*", requireAuth);

consentRoutes.get("/", async (c) => {
  const user = getAuthUser(c);
  const rows = await db
    .select()
    .from(userConsents)
    .where(eq(userConsents.userId, user.id))
    .orderBy(desc(userConsents.createdAt));

  return jsonData(c, {
    active: rows.filter((row) => row.revokedAt === null).map(formatConsent),
    history: rows.filter((row) => row.revokedAt !== null).map(formatConsent),
    revocable_types: consentTypeSchema.options
  });
});

consentRoutes.post("/", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, consentCreateSchema);
  const now = new Date();

  const result = await db.transaction(async (tx) => {
    const [active] = await tx
      .select()
      .from(userConsents)
      .where(
        and(
          eq(userConsents.userId, user.id),
          eq(userConsents.consentType, body.consent_type),
          isNull(userConsents.revokedAt)
        )
      )
      .limit(1);

    if (body.granted) {
      if (active && active.granted && active.policyVersion === body.policy_version) {
        return { row: active, created: false };
      }
      if (active) {
        await tx
          .update(userConsents)
          .set({ revokedAt: now })
          .where(eq(userConsents.id, active.id));
      }
      const [inserted] = await tx
        .insert(userConsents)
        .values({
          userId: user.id,
          consentType: body.consent_type,
          granted: true,
          policyVersion: body.policy_version,
          source: body.source,
          grantedAt: now
        })
        .returning();
      if (!inserted) throw new Error("Failed to record consent.");
      return { row: inserted, created: true };
    }

    if (active) {
      const [updated] = await tx
        .update(userConsents)
        .set({ revokedAt: now })
        .where(eq(userConsents.id, active.id))
        .returning();
      if (!updated) throw new Error("Failed to revoke consent.");
      return { row: updated, created: false };
    }

    const [inserted] = await tx
      .insert(userConsents)
      .values({
        userId: user.id,
        consentType: body.consent_type,
        granted: false,
        policyVersion: body.policy_version,
        source: body.source,
        grantedAt: now,
        revokedAt: now
      })
      .returning();
    if (!inserted) throw new Error("Failed to record consent.");
    return { row: inserted, created: true };
  });

  if (result.created) {
    await writeAuditLog({
      actorUserId: user.id,
      actorRole: user.role,
      action: body.granted ? "consent.granted" : "consent.denied",
      entityType: "user_consent",
      entityId: result.row.id,
      metadata: { consent_type: body.consent_type, policy_version: body.policy_version },
      requestId: c.get("requestId")
    });
    await recordActivity(user.id);
  }

  return jsonData(
    c,
    { consent: formatConsent(result.row) },
    result.created ? 201 : 200
  );
});

consentRoutes.post("/:idOrType/revoke", async (c) => {
  const user = getAuthUser(c);
  const param = c.req.param("idOrType");
  const now = new Date();

  let existing: ConsentRow | undefined;
  if (uuidPattern.test(param)) {
    const [row] = await db
      .select()
      .from(userConsents)
      .where(and(eq(userConsents.id, param), eq(userConsents.userId, user.id)))
      .limit(1);
    existing = row;
  } else {
    const parsedType = consentTypeSchema.safeParse(param);
    if (!parsedType.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        400,
        `Consent identifier must be a valid UUID or one of: ${consentTypeSchema.options.join(", ")}.`
      );
    }
    const [row] = await db
      .select()
      .from(userConsents)
      .where(
        and(
          eq(userConsents.userId, user.id),
          eq(userConsents.consentType, parsedType.data),
          isNull(userConsents.revokedAt)
        )
      )
      .limit(1);
    existing = row;
  }

  if (!existing) {
    throw new AppError("CONSENT_NOT_FOUND", 404, "Consent record was not found.");
  }

  if (existing.revokedAt) {
    return jsonData(c, { consent: formatConsent(existing), already_revoked: true });
  }

  const [updated] = await db
    .update(userConsents)
    .set({ revokedAt: now })
    .where(and(eq(userConsents.id, existing.id), eq(userConsents.userId, user.id)))
    .returning();
  if (!updated) throw new Error("Failed to revoke consent.");

  await writeAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: "consent.revoked",
    entityType: "user_consent",
    entityId: updated.id,
    metadata: { consent_type: updated.consentType },
    requestId: c.get("requestId")
  });
  await recordActivity(user.id);

  return jsonData(c, { consent: formatConsent(updated), already_revoked: false });
});

export { consentRoutes };
export default consentRoutes;
