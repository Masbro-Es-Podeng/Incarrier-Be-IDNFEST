import { Hono } from "hono";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import { careerCatalog } from "../../db/schema/career.js";
import { userLearningBookmarks } from "../../db/schema/learning.js";
import { learningResources } from "../../db/schema/resources.js";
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

const bookmarkPostSchema = z
  .object({
    is_bookmarked: z.boolean().optional()
  })
  .strict();

const progressPatchSchema = z
  .object({
    is_completed: z.boolean().optional(),
    progress_percent: z.number().int().min(0).max(100).optional()
  })
  .strict()
  .refine(
    (data) => data.is_completed !== undefined || data.progress_percent !== undefined,
    { message: "Provide is_completed or progress_percent." }
  );

export const learningRoutes = new Hono<AppEnv>();
learningRoutes.use("*", requireAuth);

learningRoutes.get("/learning-resources", async (c) => {
  const user = getAuthUser(c);
  const skillId = parseQueryParam(c, "skill_id");
  const careerSlug = parseQueryParam(c, "career_slug");
  const level = parseQueryParam(c, "level");
  const locale = parseQueryParam(c, "locale");
  const format = parseQueryParam(c, "format");
  const q = parseQueryParam(c, "q")?.toLowerCase();

  let careerIdFilter: string | undefined;
  if (careerSlug) {
    const [career] = await db
      .select({ id: careerCatalog.id })
      .from(careerCatalog)
      .where(eq(careerCatalog.slug, careerSlug))
      .limit(1);
    careerIdFilter = career?.id;
  }

  const [resources, bookmarks] = await Promise.all([
    db
      .select()
      .from(learningResources)
      .where(eq(learningResources.lifecycleStatus, "published"))
      .orderBy(asc(learningResources.title)),
    db
      .select()
      .from(userLearningBookmarks)
      .where(eq(userLearningBookmarks.userId, user.id))
  ]);

  const bookmarkByResource = new Map(bookmarks.map((b) => [b.resourceId, b]));

  const filtered = resources.filter((r) => {
    if (skillId && r.skillId !== skillId) return false;
    if (careerSlug && r.careerId !== careerIdFilter) return false;
    if (level && r.level !== level) return false;
    if (locale && r.locale !== locale) return false;
    if (format && r.format !== format) return false;
    if (q) {
      const hay = `${r.title} ${r.provider} ${r.description ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return jsonData(c, {
    resources: filtered.map((r) => {
      const bm = bookmarkByResource.get(r.id);
      let externalDomain: string | null = null;
      try {
        externalDomain = new URL(r.url).hostname;
      } catch {
        externalDomain = null;
      }
      return {
        id: r.id,
        title: r.title,
        provider: r.provider,
        url: r.url,
        external_domain: externalDomain,
        requires_internet: true,
        format: r.format,
        level: r.level,
        locale: r.locale,
        duration_minutes: r.durationMinutes,
        description: r.description,
        license_note: r.licenseNote,
        terms_url: r.termsUrl,
        is_free: r.isFree,
        skill_id: r.skillId,
        career_id: r.careerId,
        last_checked_at: r.lastCheckedAt.toISOString(),
        source: r.source,
        source_version: r.sourceVersion,
        user_state: {
          is_bookmarked: bm?.isBookmarked ?? false,
          is_completed: bm?.isCompleted ?? false,
          progress_percent: bm?.progressPercent ?? 0,
          completed_at: bm?.completedAt?.toISOString() ?? null
        }
      };
    }),
    total: filtered.length
  });
});

learningRoutes.post("/learning-resources/:id/bookmark", async (c) => {
  const user = getAuthUser(c);
  const resourceId = parseUuidParam(c.req.param("id"), "id");

  const [resource] = await db
    .select()
    .from(learningResources)
    .where(eq(learningResources.id, resourceId))
    .limit(1);
  if (!resource) {
    throw new AppError("RESOURCE_NOT_FOUND", 404, "Learning resource was not found.");
  }

  let requestedState: boolean | undefined;
  const contentType = c.req.header("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const raw = await c.req.text();
    if (raw.trim().length > 0) {
      const parsed = bookmarkPostSchema.safeParse(JSON.parse(raw));
      if (parsed.success) requestedState = parsed.data.is_bookmarked;
    }
  }

  const now = new Date();
  const [existing] = await db
    .select()
    .from(userLearningBookmarks)
    .where(
      and(
        eq(userLearningBookmarks.userId, user.id),
        eq(userLearningBookmarks.resourceId, resourceId)
      )
    )
    .limit(1);

  const nextBookmarked = requestedState ?? !(existing?.isBookmarked ?? false);

  const [saved] = existing
    ? await db
        .update(userLearningBookmarks)
        .set({ isBookmarked: nextBookmarked, updatedAt: now })
        .where(eq(userLearningBookmarks.id, existing.id))
        .returning()
    : await db
        .insert(userLearningBookmarks)
        .values({
          userId: user.id,
          resourceId,
          isBookmarked: nextBookmarked,
          updatedAt: now
        })
        .returning();

  await recordActivity(user.id);

  return jsonData(c, {
    resource_id: resourceId,
    is_bookmarked: saved?.isBookmarked ?? nextBookmarked,
    is_completed: saved?.isCompleted ?? false,
    progress_percent: saved?.progressPercent ?? 0,
    updated_at: saved?.updatedAt.toISOString() ?? now.toISOString()
  });
});

learningRoutes.patch("/learning-resources/:id/progress", async (c) => {
  const user = getAuthUser(c);
  const resourceId = parseUuidParam(c.req.param("id"), "id");
  const body = await parseJsonBody(c, progressPatchSchema);

  const [resource] = await db
    .select()
    .from(learningResources)
    .where(eq(learningResources.id, resourceId))
    .limit(1);
  if (!resource) {
    throw new AppError("RESOURCE_NOT_FOUND", 404, "Learning resource was not found.");
  }

  const now = new Date();
  const [existing] = await db
    .select()
    .from(userLearningBookmarks)
    .where(
      and(
        eq(userLearningBookmarks.userId, user.id),
        eq(userLearningBookmarks.resourceId, resourceId)
      )
    )
    .limit(1);

  const nextCompleted =
    body.is_completed ??
    (body.progress_percent === 100 ? true : (existing?.isCompleted ?? false));
  const nextPercent =
    body.progress_percent ?? (nextCompleted ? 100 : (existing?.progressPercent ?? 0));
  const completedAt = nextCompleted ? (existing?.completedAt ?? now) : null;

  const [saved] = existing
    ? await db
        .update(userLearningBookmarks)
        .set({
          isCompleted: nextCompleted,
          progressPercent: nextPercent,
          completedAt,
          updatedAt: now
        })
        .where(eq(userLearningBookmarks.id, existing.id))
        .returning()
    : await db
        .insert(userLearningBookmarks)
        .values({
          userId: user.id,
          resourceId,
          isBookmarked: false,
          isCompleted: nextCompleted,
          progressPercent: nextPercent,
          completedAt,
          updatedAt: now
        })
        .returning();

  await recordActivity(user.id);

  return jsonData(c, {
    resource_id: resourceId,
    is_bookmarked: saved?.isBookmarked ?? false,
    is_completed: saved?.isCompleted ?? nextCompleted,
    progress_percent: saved?.progressPercent ?? nextPercent,
    completed_at: saved?.completedAt?.toISOString() ?? null,
    updated_at: saved?.updatedAt.toISOString() ?? now.toISOString()
  });
});

export default learningRoutes;
