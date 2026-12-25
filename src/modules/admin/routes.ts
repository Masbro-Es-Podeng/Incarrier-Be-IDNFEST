import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import {
  auditLogs,
  contentRevisions,
  modelManifests,
  rubricVersions
} from "../../db/schema/governance.js";
import { AppError } from "../../lib/errors.js";
import { getAuthUser, jsonData, parseJsonBody } from "../../lib/http.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { writeAuditLog } from "../../services/audit.js";
import type { AppEnv } from "../../types/app.js";

const rubricPatchSchema = z
  .object({
    status: z.enum(["pending_approval", "approved", "retired", "test_fixture"]).optional(),
    scoring_enabled: z.boolean().optional(),
    descriptors: z.record(z.string(), z.unknown()).optional(),
    reason: z.string().trim().min(1).max(500).optional()
  })
  .strict();

export const adminRoutes = new Hono<AppEnv>();
adminRoutes.use("*", requireAuth, requireRole("admin", "editor"));

adminRoutes.get("/rubrics", async (c) => {
  const rows = await db.select().from(rubricVersions).orderBy(desc(rubricVersions.createdAt));
  return jsonData(c, { rubrics: rows });
});

adminRoutes.patch("/rubrics/:version", requireRole("admin"), async (c) => {
  const user = getAuthUser(c);
  const version = c.req.param("version").trim();
  const body = await parseJsonBody(c, rubricPatchSchema);

  const [existing] = await db
    .select()
    .from(rubricVersions)
    .where(eq(rubricVersions.version, version))
    .limit(1);
  if (!existing) {
    throw new AppError("RUBRIC_NOT_FOUND", 404, "Rubric version was not found.");
  }

  const nextStatus = body.status ?? existing.status;
  const nextScoringEnabled = body.scoring_enabled ?? existing.scoringEnabled;

  // Governance approval gate (OD-09 / T-09): unapproved rubrics cannot enable production scoring.
  if (nextScoringEnabled && nextStatus !== "approved" && existing.status !== "test_fixture") {
    throw new AppError(
      "RUBRIC_APPROVAL_REQUIRED",
      400,
      "Scoring cannot be enabled on a rubric version until its status is formally approved."
    );
  }
  if (body.status === "approved" && existing.status !== "approved" && !body.reason) {
    throw new AppError(
      "APPROVAL_REASON_REQUIRED",
      400,
      "Approving a rubric version requires an explicit audit reason/reference."
    );
  }
  if (existing.status === "approved" && body.descriptors !== undefined) {
    throw new AppError(
      "APPROVED_RUBRIC_IMMUTABLE",
      409,
      "Approved rubric descriptors are immutable. Create a new rubric version instead."
    );
  }

  const now = new Date();
  const [updated] = await db
    .update(rubricVersions)
    .set({
      status: nextStatus,
      scoringEnabled: nextScoringEnabled,
      descriptorsJson: body.descriptors ?? existing.descriptorsJson,
      approvedBy:
        body.status === "approved" && existing.status !== "approved"
          ? user.email
          : existing.approvedBy,
      approvedAt:
        body.status === "approved" && existing.status !== "approved"
          ? now
          : existing.approvedAt,
      updatedAt: now
    })
    .where(eq(rubricVersions.version, version))
    .returning();

  await db.insert(contentRevisions).values({
    entityType: "rubric_version",
    entityId: version,
    version,
    action: "updated",
    statusFrom: existing.status,
    statusTo: updated?.status ?? existing.status,
    editorUserId: user.id,
    reviewerUserId: user.id,
    reason: body.reason ?? null
  });

  await writeAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: "admin.rubric_updated",
    entityType: "rubric_version",
    entityId: version,
    requestId: c.get("requestId")
  });

  return jsonData(c, { rubric: updated });
});

adminRoutes.get("/model-manifests", async (c) => {
  const rows = await db.select().from(modelManifests).orderBy(desc(modelManifests.createdAt));
  return jsonData(c, { manifests: rows });
});

adminRoutes.get("/audit-logs", requireRole("admin"), async (c) => {
  const rows = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(100);
  return jsonData(c, { audit_logs: rows });
});

export default adminRoutes;
