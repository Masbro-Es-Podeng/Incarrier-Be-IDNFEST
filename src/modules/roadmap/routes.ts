import { Hono } from "hono";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import { careerCatalog, careerSkills, skills, userTargetCareers } from "../../db/schema/career.js";
import { learningResources } from "../../db/schema/resources.js";
import { roadmapItems, roadmapPlans } from "../../db/schema/skills.js";
import {
  getAuthUser,
  jsonData,
  parseJsonBody,
  parseQueryParam,
  parseUuidParam
} from "../../lib/http.js";
import { AppError } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { recordActivity } from "../../services/activity.js";
import type { AppEnv } from "../../types/app.js";

const roadmapItemPatchSchema = z
  .object({
    status: z.enum(["todo", "learning", "done"]).optional(),
    order_index: z.number().int().min(1).max(200).optional(),
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(1000).nullable().optional()
  })
  .strict()
  .refine(
    (data) =>
      data.status !== undefined ||
      data.order_index !== undefined ||
      data.title !== undefined ||
      data.description !== undefined,
    { message: "At least one field must be provided." }
  );

export const roadmapRoutes = new Hono<AppEnv>();
roadmapRoutes.use("*", requireAuth);

roadmapRoutes.get("/roadmap", async (c) => {
  const user = getAuthUser(c);
  const requestedSlug = parseQueryParam(c, "career_slug");

  let career: typeof careerCatalog.$inferSelect | undefined;
  if (requestedSlug) {
    const [row] = await db
      .select()
      .from(careerCatalog)
      .where(and(eq(careerCatalog.slug, requestedSlug), eq(careerCatalog.lifecycleStatus, "published")))
      .limit(1);
    career = row;
  } else {
    const targets = await db
      .select({
        career: careerCatalog,
        isPrimary: userTargetCareers.isPrimary
      })
      .from(userTargetCareers)
      .innerJoin(careerCatalog, eq(userTargetCareers.careerId, careerCatalog.id))
      .where(eq(userTargetCareers.userId, user.id));
    career = targets.find((t) => t.isPrimary)?.career ?? targets[0]?.career;
  }

  if (!career) {
    return jsonData(c, {
      plan: null,
      items: [],
      message: "Pilih target karier terlebih dahulu untuk melihat roadmap belajar."
    });
  }

  let [plan] = await db
    .select()
    .from(roadmapPlans)
    .where(
      and(
        eq(roadmapPlans.userId, user.id),
        eq(roadmapPlans.careerId, career.id),
        eq(roadmapPlans.status, "active")
      )
    )
    .limit(1);

  if (!plan) {
    const reqSkills = await db
      .select({
        skillId: skills.id,
        name: skills.name,
        description: skills.description,
        isCore: careerSkills.isCore,
        sortOrder: careerSkills.sortOrder
      })
      .from(careerSkills)
      .innerJoin(skills, eq(careerSkills.skillId, skills.id))
      .where(eq(careerSkills.careerId, career.id))
      .orderBy(asc(careerSkills.sortOrder));

    const resources = await db
      .select()
      .from(learningResources)
      .where(eq(learningResources.lifecycleStatus, "published"));

    plan = await db.transaction(async (tx) => {
      const [createdPlan] = await tx
        .insert(roadmapPlans)
        .values({
          userId: user.id,
          careerId: career.id,
          title: `Roadmap ${career.title}`,
          status: "active",
          snapshotJson: {
            career_slug: career.slug,
            career_title: career.title,
            source: career.source,
            source_version: career.sourceVersion
          }
        })
        .returning();
      if (!createdPlan) throw new Error("Failed to create roadmap plan.");

      for (let i = 0; i < reqSkills.length; i += 1) {
        const s = reqSkills[i];
        if (!s) continue;
        const matchedResource = resources.find((r) => r.skillId === s.skillId) ?? null;
        await tx.insert(roadmapItems).values({
          planId: createdPlan.id,
          userId: user.id,
          skillId: s.skillId,
          resourceId: matchedResource?.id ?? null,
          title: s.name,
          description: s.description,
          itemType: s.isCore ? "core_skill" : "supporting_skill",
          status: "todo",
          orderIndex: i + 1,
          rationale: s.isCore
            ? `Skill inti untuk peran ${career.title}.`
            : `Skill pendukung untuk peran ${career.title}.`,
          timeEstimateMinutes: matchedResource?.durationMinutes ?? null
        });
      }

      return createdPlan;
    });
  }

  const items = await db
    .select()
    .from(roadmapItems)
    .where(and(eq(roadmapItems.planId, plan.id), eq(roadmapItems.userId, user.id)))
    .orderBy(asc(roadmapItems.orderIndex));

  return jsonData(c, {
    plan: {
      id: plan.id,
      career_id: plan.careerId,
      career_slug: career.slug,
      career_title: career.title,
      title: plan.title,
      status: plan.status,
      snapshot: plan.snapshotJson,
      created_at: plan.createdAt.toISOString(),
      updated_at: plan.updatedAt.toISOString()
    },
    items: items.map((item) => ({
      id: item.id,
      skill_id: item.skillId,
      resource_id: item.resourceId,
      title: item.title,
      description: item.description,
      item_type: item.itemType,
      status: item.status,
      order_index: item.orderIndex,
      prerequisite_skill_id: item.prerequisiteSkillId,
      rationale: item.rationale,
      time_estimate_minutes: item.timeEstimateMinutes,
      updated_at: item.updatedAt.toISOString()
    }))
  });
});

roadmapRoutes.patch("/roadmap/items/:itemId", async (c) => {
  const user = getAuthUser(c);
  const itemId = parseUuidParam(c.req.param("itemId"), "itemId");
  const body = await parseJsonBody(c, roadmapItemPatchSchema);

  const [existing] = await db
    .select()
    .from(roadmapItems)
    .where(and(eq(roadmapItems.id, itemId), eq(roadmapItems.userId, user.id)))
    .limit(1);

  if (!existing) {
    throw new AppError("ROADMAP_ITEM_NOT_FOUND", 404, "Roadmap item was not found.");
  }

  const now = new Date();
  const [updated] = await db
    .update(roadmapItems)
    .set({
      status: body.status ?? existing.status,
      orderIndex: body.order_index ?? existing.orderIndex,
      title: body.title ?? existing.title,
      description: body.description !== undefined ? body.description : existing.description,
      updatedAt: now
    })
    .where(and(eq(roadmapItems.id, itemId), eq(roadmapItems.userId, user.id)))
    .returning();

  await recordActivity(user.id);

  return jsonData(c, {
    id: updated?.id ?? existing.id,
    status: updated?.status ?? existing.status,
    order_index: updated?.orderIndex ?? existing.orderIndex,
    title: updated?.title ?? existing.title,
    description: updated?.description ?? existing.description,
    updated_at: updated?.updatedAt.toISOString() ?? now.toISOString()
  });
});

export default roadmapRoutes;
