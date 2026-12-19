import { Hono } from "hono";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import {
  auditLogs,
  contentRevisions,
  modelManifests,
  rubricVersions
} from "../../db/schema/governance.js";
import { questionBank } from "../../db/schema/interview.js";
import { learningLessons, learningUnits } from "../../db/schema/learning.js";
import { AppError } from "../../lib/errors.js";
import { getAuthUser, jsonData, parseJsonBody, parseUuidParam } from "../../lib/http.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { writeAuditLog } from "../../services/audit.js";
import type { AppEnv } from "../../types/app.js";

const createQuestionSchema = z
  .object({
    question_code: z.string().trim().min(2).max(60),
    version: z.number().int().positive().default(1),
    career_slug: z.string().trim().min(1).max(120).nullable().optional(),
    question_text: z.string().trim().min(10).max(2000),
    probes: z.array(z.string().trim().min(1).max(400)).default([]),
    competency_tags: z.array(z.string().trim().min(1).max(80)).default([]),
    level: z.enum(["entry", "junior", "intermediate", "senior"]).default("entry"),
    question_type: z.enum([
      "introduction",
      "motivation",
      "experience",
      "problem_solving",
      "collaboration",
      "communication",
      "ethics_safety",
      "situational"
    ]),
    locale: z.string().trim().min(2).max(20).default("id-ID"),
    rubric_version: z.string().trim().min(1).max(120).default("ai-default"),
    source: z.string().trim().min(1).max(120).default("team_authored")
  })
  .strict();

const questionStatusPatchSchema = z
  .object({
    lifecycle_status: z.enum(["draft", "review", "approved", "published", "retired"]),
    reason: z.string().trim().min(1).max(500).optional()
  })
  .strict();

const rubricPatchSchema = z
  .object({
    status: z.enum(["pending_approval", "approved", "retired", "test_fixture"]).optional(),
    scoring_enabled: z.boolean().optional(),
    descriptors: z.record(z.string(), z.unknown()).optional(),
    reason: z.string().trim().min(1).max(500).optional()
  })
  .strict();

const createLearningUnitSchema = z
  .object({
    slug: z.string().trim().min(2).max(120),
    title: z.string().trim().min(2).max(200),
    description: z.string().trim().max(2000).nullable().optional(),
    category: z.string().trim().min(2).max(80).default("interview_fundamentals"),
    level: z.enum(["beginner", "intermediate", "advanced", "all"]).default("all"),
    locale: z.string().trim().min(2).max(20).default("id-ID"),
    order_index: z.number().int().min(1).max(500).default(1),
    estimated_minutes: z.number().int().min(1).max(600).nullable().optional(),
    lifecycle_status: z.enum(["draft", "review", "approved", "published", "retired"]).default("published")
  })
  .strict();

const createLearningLessonSchema = z
  .object({
    slug: z.string().trim().min(2).max(120),
    title: z.string().trim().min(2).max(200),
    summary: z.string().trim().max(1000).nullable().optional(),
    content_markdown: z.string().trim().min(1).max(50000),
    order_index: z.number().int().min(1).max(500).default(1),
    estimated_minutes: z.number().int().min(1).max(600).nullable().optional(),
    lifecycle_status: z.enum(["draft", "review", "approved", "published", "retired"]).default("published")
  })
  .strict();

export const adminRoutes = new Hono<AppEnv>();
adminRoutes.use("*", requireAuth, requireRole("admin", "editor"));

adminRoutes.get("/questions", async (c) => {
  const rows = await db
    .select()
    .from(questionBank)
    .orderBy(desc(questionBank.createdAt))
    .limit(100);
  return jsonData(c, { questions: rows });
});

adminRoutes.post("/questions", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, createQuestionSchema);

  const [created] = await db
    .insert(questionBank)
    .values({
      questionCode: body.question_code,
      version: body.version,
      careerSlug: body.career_slug ?? null,
      questionText: body.question_text,
      probesJson: body.probes,
      competencyTagsJson: body.competency_tags,
      level: body.level,
      questionType: body.question_type,
      locale: body.locale,
      owner: user.email,
      rubricVersion: body.rubric_version,
      source: body.source,
      lifecycleStatus: "draft"
    })
    .returning();
  if (!created) throw new Error("Failed to create question.");

  await db.insert(contentRevisions).values({
    entityType: "question_bank",
    entityId: created.id,
    version: String(created.version),
    action: "created",
    statusTo: "draft",
    editorUserId: user.id,
    source: body.source
  });

  await writeAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: "admin.question_created",
    entityType: "question_bank",
    entityId: created.id,
    requestId: c.get("requestId")
  });

  return jsonData(c, { question: created }, 201);
});

adminRoutes.patch("/questions/:id/status", async (c) => {
  const user = getAuthUser(c);
  const id = parseUuidParam(c.req.param("id"), "id");
  const body = await parseJsonBody(c, questionStatusPatchSchema);

  if (
    ["approved", "published", "retired"].includes(body.lifecycle_status) &&
    user.role !== "admin"
  ) {
    throw new AppError(
      "FORBIDDEN",
      403,
      "Only admin users can approve, publish, or retire question bank items."
    );
  }

  const [existing] = await db
    .select()
    .from(questionBank)
    .where(eq(questionBank.id, id))
    .limit(1);
  if (!existing) {
    throw new AppError("QUESTION_NOT_FOUND", 404, "Question was not found.");
  }

  const now = new Date();
  const [updated] = await db
    .update(questionBank)
    .set({
      lifecycleStatus: body.lifecycle_status,
      reviewer: user.role === "admin" ? user.email : existing.reviewer,
      reviewedAt: user.role === "admin" ? now : existing.reviewedAt,
      updatedAt: now
    })
    .where(eq(questionBank.id, id))
    .returning();

  await db.insert(contentRevisions).values({
    entityType: "question_bank",
    entityId: id,
    version: String(existing.version),
    action: "status_changed",
    statusFrom: existing.lifecycleStatus,
    statusTo: body.lifecycle_status,
    editorUserId: user.id,
    reviewerUserId: user.role === "admin" ? user.id : null,
    reason: body.reason ?? null
  });

  await writeAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: "admin.question_status_updated",
    entityType: "question_bank",
    entityId: id,
    metadata: { from: existing.lifecycleStatus, to: body.lifecycle_status },
    requestId: c.get("requestId")
  });

  return jsonData(c, { question: updated });
});

adminRoutes.get("/learning/units", async (c) => {
  const units = await db.select().from(learningUnits).orderBy(asc(learningUnits.orderIndex));
  return jsonData(c, { units });
});

adminRoutes.post("/learning/units", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, createLearningUnitSchema);

  const [created] = await db
    .insert(learningUnits)
    .values({
      slug: body.slug,
      title: body.title,
      description: body.description ?? null,
      category: body.category,
      level: body.level,
      locale: body.locale,
      orderIndex: body.order_index,
      estimatedMinutes: body.estimated_minutes ?? null,
      lifecycleStatus: body.lifecycle_status
    })
    .returning();
  if (!created) throw new Error("Failed to create learning unit.");

  await writeAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: "admin.learning_unit_created",
    entityType: "learning_unit",
    entityId: created.id,
    requestId: c.get("requestId")
  });

  return jsonData(c, { unit: created }, 201);
});

adminRoutes.post("/learning/units/:unitId/lessons", async (c) => {
  const user = getAuthUser(c);
  const unitId = parseUuidParam(c.req.param("unitId"), "unitId");
  const body = await parseJsonBody(c, createLearningLessonSchema);

  const [unit] = await db
    .select({ id: learningUnits.id })
    .from(learningUnits)
    .where(eq(learningUnits.id, unitId))
    .limit(1);
  if (!unit) {
    throw new AppError("LEARNING_UNIT_NOT_FOUND", 404, "Learning unit was not found.");
  }

  const [created] = await db
    .insert(learningLessons)
    .values({
      unitId,
      slug: body.slug,
      title: body.title,
      summary: body.summary ?? null,
      contentMarkdown: body.content_markdown,
      orderIndex: body.order_index,
      estimatedMinutes: body.estimated_minutes ?? null,
      lifecycleStatus: body.lifecycle_status
    })
    .returning();
  if (!created) throw new Error("Failed to create learning lesson.");

  await writeAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: "admin.learning_lesson_created",
    entityType: "learning_lesson",
    entityId: created.id,
    requestId: c.get("requestId")
  });

  return jsonData(c, { lesson: created }, 201);
});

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

  const now = new Date();
  const [updated] = await db
    .update(rubricVersions)
    .set({
      status: body.status ?? existing.status,
      scoringEnabled: body.scoring_enabled ?? existing.scoringEnabled,
      descriptorsJson: body.descriptors ?? existing.descriptorsJson,
      approvedBy: body.status === "approved" ? user.email : existing.approvedBy,
      approvedAt: body.status === "approved" ? now : existing.approvedAt,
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
