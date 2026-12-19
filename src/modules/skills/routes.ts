import { Hono } from "hono";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import { careerCatalog, careerSkills, skills, userTargetCareers } from "../../db/schema/career.js";
import { userSkillEvidence, userSkillProgress } from "../../db/schema/skills.js";
import { getAuthUser, jsonData, parseJsonBody, parseUuidParam } from "../../lib/http.js";
import { AppError } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { recordActivity } from "../../services/activity.js";
import type { AppEnv } from "../../types/app.js";

const skillProgressPatchSchema = z
  .object({
    status: z.enum(["todo", "learning", "done"]).optional(),
    self_rating: z.number().int().min(1).max(5).nullable().optional(),
    evidence_note: z.string().trim().max(2000).nullable().optional()
  })
  .strict()
  .refine(
    (data) =>
      data.status !== undefined ||
      data.self_rating !== undefined ||
      data.evidence_note !== undefined,
    { message: "At least one field must be provided." }
  );

const skillEvidenceCreateSchema = z
  .object({
    evidence_type: z.enum(["project", "pkl", "organization", "task", "portfolio", "other"]),
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(2000),
    occurred_on: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "occurred_on must be YYYY-MM-DD")
      .nullable()
      .optional()
  })
  .strict();

export const skillsRoutes = new Hono<AppEnv>();
skillsRoutes.use("*", requireAuth);

skillsRoutes.get("/skill-profile", async (c) => {
  const user = getAuthUser(c);

  const [targetCareers, progressRows, evidenceRows] = await Promise.all([
    db
      .select({
        careerId: careerCatalog.id,
        slug: careerCatalog.slug,
        title: careerCatalog.title,
        isPrimary: userTargetCareers.isPrimary
      })
      .from(userTargetCareers)
      .innerJoin(careerCatalog, eq(userTargetCareers.careerId, careerCatalog.id))
      .where(eq(userTargetCareers.userId, user.id)),
    db
      .select()
      .from(userSkillProgress)
      .where(eq(userSkillProgress.userId, user.id)),
    db
      .select()
      .from(userSkillEvidence)
      .where(eq(userSkillEvidence.userId, user.id))
      .orderBy(desc(userSkillEvidence.createdAt))
  ]);

  const progressBySkill = new Map(progressRows.map((p) => [p.skillId, p]));
  const evidenceBySkill = new Map<string, typeof evidenceRows>();
  for (const ev of evidenceRows) {
    const list = evidenceBySkill.get(ev.skillId) ?? [];
    list.push(ev);
    evidenceBySkill.set(ev.skillId, list);
  }

  let requiredSkills: Array<{
    skillId: string;
    slug: string;
    name: string;
    category: string | null;
    description: string | null;
    careerSlug: string;
    isCore: boolean;
    importanceLevel: number | null;
    expectedLevel: number | null;
    source: string;
    sourceVersion: string;
  }> = [];

  if (targetCareers.length > 0) {
    requiredSkills = await db
      .select({
        skillId: skills.id,
        slug: skills.slug,
        name: skills.name,
        category: skills.category,
        description: skills.description,
        careerSlug: careerCatalog.slug,
        isCore: careerSkills.isCore,
        importanceLevel: careerSkills.importanceLevel,
        expectedLevel: careerSkills.expectedLevel,
        source: careerSkills.source,
        sourceVersion: careerSkills.sourceVersion
      })
      .from(careerSkills)
      .innerJoin(skills, eq(careerSkills.skillId, skills.id))
      .innerJoin(careerCatalog, eq(careerSkills.careerId, careerCatalog.id))
      .where(inArray(careerSkills.careerId, targetCareers.map((t) => t.careerId)))
      .orderBy(asc(careerSkills.sortOrder));
  }

  const seenSkillIds = new Set<string>();
  const skillProfileItems = [];

  for (const req of requiredSkills) {
    if (seenSkillIds.has(req.skillId)) continue;
    seenSkillIds.add(req.skillId);
    const prog = progressBySkill.get(req.skillId);
    const evs = evidenceBySkill.get(req.skillId) ?? [];

    // Crucial PRD rule: unknown skills MUST stay unknown (null self_rating, not 0).
    skillProfileItems.push({
      skill_id: req.skillId,
      slug: req.slug,
      name: req.name,
      category: req.category,
      description: req.description,
      career_slug: req.careerSlug,
      is_core: req.isCore,
      importance_level: req.importanceLevel,
      expected_level: req.expectedLevel,
      status: prog ? prog.status : "unknown",
      self_rating: prog ? prog.selfRating : null,
      is_self_reported: prog ? prog.isSelfReported : false,
      evidence_note: prog ? prog.evidenceNote : null,
      evidence_items: evs.map((e) => ({
        id: e.id,
        evidence_type: e.evidenceType,
        title: e.title,
        description: e.description,
        occurred_on: e.occurredOn,
        is_user_declared: true,
        created_at: e.createdAt.toISOString()
      })),
      source: req.source,
      source_version: req.sourceVersion
    });
  }

  // Also include tracked skills outside current target careers
  const extraSkillIds = progressRows
    .map((p) => p.skillId)
    .filter((id) => !seenSkillIds.has(id));
  if (extraSkillIds.length > 0) {
    const extraSkills = await db
      .select()
      .from(skills)
      .where(inArray(skills.id, extraSkillIds));
    for (const s of extraSkills) {
      const prog = progressBySkill.get(s.id);
      const evs = evidenceBySkill.get(s.id) ?? [];
      skillProfileItems.push({
        skill_id: s.id,
        slug: s.slug,
        name: s.name,
        category: s.category,
        description: s.description,
        career_slug: null,
        is_core: false,
        importance_level: null,
        expected_level: null,
        status: prog ? prog.status : "unknown",
        self_rating: prog ? prog.selfRating : null,
        is_self_reported: prog ? prog.isSelfReported : false,
        evidence_note: prog ? prog.evidenceNote : null,
        evidence_items: evs.map((e) => ({
          id: e.id,
          evidence_type: e.evidenceType,
          title: e.title,
          description: e.description,
          occurred_on: e.occurredOn,
          is_user_declared: true,
          created_at: e.createdAt.toISOString()
        })),
        source: s.source,
        source_version: s.sourceVersion
      });
    }
  }

  return jsonData(c, {
    target_careers: targetCareers.map((t) => ({
      career_id: t.careerId,
      slug: t.slug,
      title: t.title,
      is_primary: t.isPrimary
    })),
    skills: skillProfileItems,
    note: "Self-rating bersifat self-reported dan bukti proyek adalah catatan pengguna. Skill yang belum diisi berstatus unknown (bukan nol)."
  });
});

skillsRoutes.patch("/skills/:skillId/progress", async (c) => {
  const user = getAuthUser(c);
  const skillId = parseUuidParam(c.req.param("skillId"), "skillId");
  const body = await parseJsonBody(c, skillProgressPatchSchema);

  const [skillRow] = await db.select().from(skills).where(eq(skills.id, skillId)).limit(1);
  if (!skillRow) {
    throw new AppError("SKILL_NOT_FOUND", 404, "Skill was not found.");
  }

  const now = new Date();
  const [existing] = await db
    .select()
    .from(userSkillProgress)
    .where(and(eq(userSkillProgress.userId, user.id), eq(userSkillProgress.skillId, skillId)))
    .limit(1);

  const [saved] = existing
    ? await db
        .update(userSkillProgress)
        .set({
          status: body.status ?? existing.status,
          selfRating: body.self_rating !== undefined ? body.self_rating : existing.selfRating,
          isSelfReported: true,
          evidenceNote:
            body.evidence_note !== undefined ? body.evidence_note : existing.evidenceNote,
          updatedAt: now
        })
        .where(eq(userSkillProgress.id, existing.id))
        .returning()
    : await db
        .insert(userSkillProgress)
        .values({
          userId: user.id,
          skillId,
          status: body.status ?? "todo",
          selfRating: body.self_rating ?? null,
          isSelfReported: true,
          evidenceNote: body.evidence_note ?? null,
          updatedAt: now
        })
        .returning();

  await recordActivity(user.id);

  return jsonData(c, {
    skill_id: skillId,
    slug: skillRow.slug,
    name: skillRow.name,
    status: saved?.status ?? "todo",
    self_rating: saved?.selfRating ?? null,
    is_self_reported: true,
    evidence_note: saved?.evidenceNote ?? null,
    updated_at: saved?.updatedAt.toISOString() ?? now.toISOString()
  });
});

skillsRoutes.post("/skills/:skillId/evidence", async (c) => {
  const user = getAuthUser(c);
  const skillId = parseUuidParam(c.req.param("skillId"), "skillId");
  const body = await parseJsonBody(c, skillEvidenceCreateSchema);

  const [skillRow] = await db.select().from(skills).where(eq(skills.id, skillId)).limit(1);
  if (!skillRow) {
    throw new AppError("SKILL_NOT_FOUND", 404, "Skill was not found.");
  }

  const [created] = await db
    .insert(userSkillEvidence)
    .values({
      userId: user.id,
      skillId,
      evidenceType: body.evidence_type,
      title: body.title,
      description: body.description,
      occurredOn: body.occurred_on ?? null
    })
    .returning();
  if (!created) throw new Error("Failed to create skill evidence.");

  await recordActivity(user.id);

  return jsonData(
    c,
    {
      id: created.id,
      skill_id: created.skillId,
      evidence_type: created.evidenceType,
      title: created.title,
      description: created.description,
      occurred_on: created.occurredOn,
      is_user_declared: true,
      created_at: created.createdAt.toISOString()
    },
    201
  );
});

export default skillsRoutes;
