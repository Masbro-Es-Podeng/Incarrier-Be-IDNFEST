import { Hono } from "hono";
import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import {
  careerCatalog,
  careerRecommendationRuns,
  careerRecommendations,
  careerSkills,
  skills,
  userCareerPreferences,
  userTargetCareers
} from "../../db/schema/career.js";
import { userProfiles } from "../../db/schema/profile.js";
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
import { writeAuditLog } from "../../services/audit.js";
import type { AppEnv } from "../../types/app.js";
import { generateCareerRecommendationsForUser } from "../personalization/service.js";
import { getOccupationProviderStatuses } from "./providers.js";
import { RECOMMENDATION_WEIGHT_KEYS } from "./recommendation.js";

const compareSchema = z
  .object({
    slugs: z.array(z.string().trim().min(1).max(120)).min(2).max(4)
  })
  .strict();

const preferencesPutSchema = z
  .object({
    interests: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
    preferred_fields: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
    weights: z.record(z.enum(RECOMMENDATION_WEIGHT_KEYS), z.number().min(0).max(1)).optional(),
    locale: z.string().trim().min(2).max(20).nullable().optional(),
    location: z.string().trim().min(1).max(120).nullable().optional(),
    exclude_career_slugs: z.array(z.string().trim().min(1).max(120)).max(50).optional()
  })
  .strict();

const targetCareersPutSchema = z
  .object({
    career_slugs: z.array(z.string().trim().min(1).max(120)).min(1).max(5),
    primary_slug: z.string().trim().min(1).max(120).optional()
  })
  .strict();

function formatCareerSummary(row: typeof careerCatalog.$inferSelect) {
  const now = new Date();
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    field: row.field,
    description: row.description,
    locale: row.locale,
    experience_levels: row.experienceLevelsJson,
    salary_note: row.salaryNote,
    provenance: {
      source: row.source,
      source_url: row.sourceUrl,
      source_version: row.sourceVersion,
      license_note: row.licenseNote,
      is_official: row.isOfficial,
      fetched_at: row.fetchedAt.toISOString(),
      expires_at: row.expiresAt.toISOString(),
      freshness: row.expiresAt > now ? "fresh" : "stale"
    }
  };
}

export const careerRoutes = new Hono<AppEnv>();
careerRoutes.use("*", requireAuth);

careerRoutes.get("/careers", async (c) => {
  const q = parseQueryParam(c, "q")?.toLowerCase();
  const field = parseQueryParam(c, "field")?.toLowerCase();
  const locale = parseQueryParam(c, "locale");

  const rows = await db
    .select()
    .from(careerCatalog)
    .where(eq(careerCatalog.lifecycleStatus, "published"))
    .orderBy(asc(careerCatalog.title));

  const filtered = rows.filter((row) => {
    if (locale && row.locale !== locale) return false;
    if (field && !row.field.toLowerCase().includes(field)) return false;
    if (q) {
      const hay = `${row.title} ${row.field} ${row.description} ${row.fieldTagsJson.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return jsonData(c, {
    careers: filtered.map(formatCareerSummary),
    total: filtered.length,
    providers: getOccupationProviderStatuses()
  });
});

careerRoutes.post("/careers/compare", async (c) => {
  const body = await parseJsonBody(c, compareSchema);
  const uniqueSlugs = Array.from(new Set(body.slugs));
  if (uniqueSlugs.length < 2) {
    throw new AppError("VALIDATION_ERROR", 400, "Provide at least 2 distinct career slugs to compare.");
  }

  const careers = await db
    .select()
    .from(careerCatalog)
    .where(
      and(
        inArray(careerCatalog.slug, uniqueSlugs),
        eq(careerCatalog.lifecycleStatus, "published")
      )
    );

  if (careers.length < 2) {
    throw new AppError("CAREER_NOT_FOUND", 404, "At least two valid published careers are required for comparison.");
  }

  const skillRows = await db
    .select({
      careerId: careerSkills.careerId,
      isCore: careerSkills.isCore,
      importanceLevel: careerSkills.importanceLevel,
      skillId: skills.id,
      slug: skills.slug,
      name: skills.name,
      category: skills.category
    })
    .from(careerSkills)
    .innerJoin(skills, eq(careerSkills.skillId, skills.id))
    .where(inArray(careerSkills.careerId, careers.map((item) => item.id)))
    .orderBy(asc(careerSkills.sortOrder));

  const skillsByCareer = new Map<string, typeof skillRows>();
  for (const s of skillRows) {
    const list = skillsByCareer.get(s.careerId) ?? [];
    list.push(s);
    skillsByCareer.set(s.careerId, list);
  }

  return jsonData(c, {
    compared_careers: careers.map((career) => ({
      ...formatCareerSummary(career),
      tasks: career.tasksJson,
      education_paths: career.educationPathsJson,
      riasec_tags: career.riasecTagsJson,
      skills: (skillsByCareer.get(career.id) ?? []).map((s) => ({
        skill_id: s.skillId,
        slug: s.slug,
        name: s.name,
        category: s.category,
        is_core: s.isCore,
        importance_level: s.importanceLevel
      }))
    }))
  });
});

careerRoutes.get("/careers/:slug", async (c) => {
  const slug = c.req.param("slug").trim();
  const [career] = await db
    .select()
    .from(careerCatalog)
    .where(and(eq(careerCatalog.slug, slug), eq(careerCatalog.lifecycleStatus, "published")))
    .limit(1);

  if (!career) {
    throw new AppError("CAREER_NOT_FOUND", 404, "Career was not found.");
  }

  const skillRows = await db
    .select({
      skillId: skills.id,
      slug: skills.slug,
      name: skills.name,
      category: skills.category,
      description: skills.description,
      isCore: careerSkills.isCore,
      importanceLevel: careerSkills.importanceLevel,
      expectedLevel: careerSkills.expectedLevel,
      source: careerSkills.source,
      sourceVersion: careerSkills.sourceVersion
    })
    .from(careerSkills)
    .innerJoin(skills, eq(careerSkills.skillId, skills.id))
    .where(eq(careerSkills.careerId, career.id))
    .orderBy(asc(careerSkills.sortOrder));

  return jsonData(c, {
    ...formatCareerSummary(career),
    tasks: career.tasksJson,
    education_paths: career.educationPathsJson,
    riasec_tags: career.riasecTagsJson,
    field_tags: career.fieldTagsJson,
    skills: skillRows.map((s) => ({
      id: s.skillId,
      slug: s.slug,
      name: s.name,
      category: s.category,
      description: s.description,
      is_core: s.isCore,
      importance_level: s.importanceLevel,
      expected_level: s.expectedLevel,
      source: s.source,
      source_version: s.sourceVersion
    }))
  });
});

careerRoutes.get("/career-recommendations", async (c) => {
  const user = getAuthUser(c);
  const refresh = parseQueryParam(c, "refresh") === "true";

  let [latestRun] = await db
    .select()
    .from(careerRecommendationRuns)
    .where(eq(careerRecommendationRuns.userId, user.id))
    .orderBy(desc(careerRecommendationRuns.generatedAt))
    .limit(1);

  if (!latestRun || refresh) {
    const generated = await generateCareerRecommendationsForUser(user.id);
    latestRun = generated.run;
  }

  const rows = await db
    .select({
      rec: careerRecommendations,
      career: careerCatalog
    })
    .from(careerRecommendations)
    .innerJoin(careerCatalog, eq(careerRecommendations.careerId, careerCatalog.id))
    .where(
      and(
        eq(careerRecommendations.runId, latestRun.id),
        eq(careerRecommendations.userId, user.id),
        isNull(careerRecommendations.hiddenAt)
      )
    )
    .orderBy(asc(careerRecommendations.rank));

  return jsonData(c, {
    run: {
      id: latestRun.id,
      algorithm_version: latestRun.algorithmVersion,
      generated_at: latestRun.generatedAt.toISOString(),
      input_snapshot: latestRun.inputSnapshotJson
    },
    exploratory: true,
    disclaimer:
      "Rekomendasi karier bersifat eksploratif menggunakan beberapa sinyal (bukan hanya RIASEC) dan tidak menentukan satu karier mutlak.",
    recommendations: rows.map(({ rec, career }) => ({
      id: rec.id,
      rank: rec.rank,
      relevance_score: rec.relevanceScore,
      reason_codes: rec.reasonCodesJson,
      factors: rec.factorsJson,
      unknowns: rec.unknownsJson,
      career: formatCareerSummary(career)
    }))
  });
});

careerRoutes.post("/career-recommendations/:id/hide", async (c) => {
  const user = getAuthUser(c);
  const recId = parseUuidParam(c.req.param("id"), "id");

  const [existing] = await db
    .select({
      rec: careerRecommendations,
      careerSlug: careerCatalog.slug
    })
    .from(careerRecommendations)
    .innerJoin(careerCatalog, eq(careerRecommendations.careerId, careerCatalog.id))
    .where(and(eq(careerRecommendations.id, recId), eq(careerRecommendations.userId, user.id)))
    .limit(1);

  if (!existing) {
    throw new AppError("RECOMMENDATION_NOT_FOUND", 404, "Career recommendation was not found.");
  }

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(careerRecommendations)
      .set({ hiddenAt: now })
      .where(eq(careerRecommendations.id, recId));

    const [prefs] = await tx
      .select()
      .from(userCareerPreferences)
      .where(eq(userCareerPreferences.userId, user.id))
      .limit(1);

    const hiddenSlugs = Array.from(
      new Set([...(prefs?.hiddenCareerSlugsJson ?? []), existing.careerSlug])
    );

    if (prefs) {
      await tx
        .update(userCareerPreferences)
        .set({ hiddenCareerSlugsJson: hiddenSlugs, updatedAt: now })
        .where(eq(userCareerPreferences.userId, user.id));
    } else {
      await tx.insert(userCareerPreferences).values({
        userId: user.id,
        hiddenCareerSlugsJson: hiddenSlugs
      });
    }
  });

  await writeAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: "career_recommendation.hidden",
    entityType: "career_recommendation",
    entityId: recId,
    metadata: { career_slug: existing.careerSlug },
    requestId: c.get("requestId")
  });

  return jsonData(c, {
    id: recId,
    career_slug: existing.careerSlug,
    hidden_at: now.toISOString()
  });
});

careerRoutes.put("/career-preferences", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, preferencesPutSchema);
  const now = new Date();

  const [existing] = await db
    .select()
    .from(userCareerPreferences)
    .where(eq(userCareerPreferences.userId, user.id))
    .limit(1);

  const values = {
    interestsJson: body.interests ?? existing?.interestsJson ?? [],
    preferredFieldsJson: body.preferred_fields ?? existing?.preferredFieldsJson ?? [],
    weightsJson: body.weights ?? existing?.weightsJson ?? {},
    locale: body.locale !== undefined ? body.locale : (existing?.locale ?? null),
    location: body.location !== undefined ? body.location : (existing?.location ?? null),
    excludeCareerSlugsJson: body.exclude_career_slugs ?? existing?.excludeCareerSlugsJson ?? [],
    updatedAt: now
  };

  const [saved] = existing
    ? await db
        .update(userCareerPreferences)
        .set(values)
        .where(eq(userCareerPreferences.userId, user.id))
        .returning()
    : await db
        .insert(userCareerPreferences)
        .values({ userId: user.id, ...values })
        .returning();

  await recordActivity(user.id);

  return jsonData(c, {
    interests: saved?.interestsJson ?? [],
    preferred_fields: saved?.preferredFieldsJson ?? [],
    weights: saved?.weightsJson ?? {},
    locale: saved?.locale ?? null,
    location: saved?.location ?? null,
    exclude_career_slugs: saved?.excludeCareerSlugsJson ?? [],
    hidden_career_slugs: saved?.hiddenCareerSlugsJson ?? [],
    updated_at: saved?.updatedAt.toISOString() ?? now.toISOString()
  });
});

careerRoutes.put("/profile/target-careers", async (c) => {
  const user = getAuthUser(c);
  const body = await parseJsonBody(c, targetCareersPutSchema);
  const uniqueSlugs = Array.from(new Set(body.career_slugs));
  const primarySlug = body.primary_slug ?? uniqueSlugs[0];

  if (!primarySlug || !uniqueSlugs.includes(primarySlug)) {
    throw new AppError("VALIDATION_ERROR", 400, "primary_slug must be included in career_slugs.");
  }

  const foundCareers = await db
    .select()
    .from(careerCatalog)
    .where(
      and(
        inArray(careerCatalog.slug, uniqueSlugs),
        eq(careerCatalog.lifecycleStatus, "published")
      )
    );

  if (foundCareers.length !== uniqueSlugs.length) {
    throw new AppError("CAREER_NOT_FOUND", 404, "One or more target career slugs were not found.");
  }

  const primaryCareer = foundCareers.find((item) => item.slug === primarySlug);
  await db.transaction(async (tx) => {
    await tx.delete(userTargetCareers).where(eq(userTargetCareers.userId, user.id));
    for (const career of foundCareers) {
      await tx.insert(userTargetCareers).values({
        userId: user.id,
        careerId: career.id,
        isPrimary: career.slug === primarySlug
      });
    }
    if (primaryCareer) {
      await tx
        .update(userProfiles)
        .set({ targetRole: primaryCareer.title, updatedAt: new Date() })
        .where(eq(userProfiles.userId, user.id));
    }
  });

  await recordActivity(user.id);

  return jsonData(c, {
    target_careers: foundCareers.map((career) => ({
      career_id: career.id,
      slug: career.slug,
      title: career.title,
      field: career.field,
      is_primary: career.slug === primarySlug
    }))
  });
});

export default careerRoutes;
