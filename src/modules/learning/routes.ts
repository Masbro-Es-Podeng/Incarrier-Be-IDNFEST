import { Hono } from "hono";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/client.js";
import {
  learningLessons,
  learningUnits,
  userLearningBookmarks,
  userLessonProgress
} from "../../db/schema/learning.js";
import { learningResources } from "../../db/schema/resources.js";
import {
  getAuthUser,
  jsonData,
  parseJsonBody,
  parseOptionalJsonBody,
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

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const learningRoutes = new Hono<AppEnv>();
learningRoutes.use("*", requireAuth);

learningRoutes.get("/learning/units", async (c) => {
  const user = getAuthUser(c);
  const locale = parseQueryParam(c, "locale");
  const level = parseQueryParam(c, "level");
  const category = parseQueryParam(c, "category");
  const q = parseQueryParam(c, "q")?.toLowerCase();

  const [units, lessons, progressRows] = await Promise.all([
    db
      .select()
      .from(learningUnits)
      .where(eq(learningUnits.lifecycleStatus, "published"))
      .orderBy(asc(learningUnits.orderIndex)),
    db
      .select()
      .from(learningLessons)
      .where(eq(learningLessons.lifecycleStatus, "published"))
      .orderBy(asc(learningLessons.orderIndex)),
    db
      .select()
      .from(userLessonProgress)
      .where(eq(userLessonProgress.userId, user.id))
  ]);

  const progressByLesson = new Map(progressRows.map((p) => [p.lessonId, p]));
  const lessonsByUnit = new Map<string, typeof lessons>();
  for (const lesson of lessons) {
    const list = lessonsByUnit.get(lesson.unitId) ?? [];
    list.push(lesson);
    lessonsByUnit.set(lesson.unitId, list);
  }

  const filtered = units.filter((u) => {
    if (locale && u.locale !== locale) return false;
    if (level && u.level !== level) return false;
    if (category && u.category !== category) return false;
    if (q) {
      const hay = `${u.title} ${u.description ?? ""} ${u.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return jsonData(c, {
    units: filtered.map((u) => {
      const unitLessons = lessonsByUnit.get(u.id) ?? [];
      const completedCount = unitLessons.filter(
        (l) => progressByLesson.get(l.id)?.isCompleted
      ).length;
      const progressPercent =
        unitLessons.length > 0 ? Math.round((completedCount / unitLessons.length) * 100) : 0;

      return {
        id: u.id,
        slug: u.slug,
        title: u.title,
        description: u.description,
        category: u.category,
        level: u.level,
        locale: u.locale,
        order_index: u.orderIndex,
        estimated_minutes: u.estimatedMinutes,
        total_lessons: unitLessons.length,
        completed_lessons: completedCount,
        progress_percent: progressPercent
      };
    }),
    total: filtered.length
  });
});

learningRoutes.get("/learning/units/:idOrSlug", async (c) => {
  const user = getAuthUser(c);
  const param = c.req.param("idOrSlug").trim();

  const [unit] = await db
    .select()
    .from(learningUnits)
    .where(
      and(
        eq(learningUnits.lifecycleStatus, "published"),
        uuidPattern.test(param) ? eq(learningUnits.id, param) : eq(learningUnits.slug, param)
      )
    )
    .limit(1);

  if (!unit) {
    throw new AppError("LEARNING_UNIT_NOT_FOUND", 404, "Learning unit was not found.");
  }

  const [lessons, progressRows] = await Promise.all([
    db
      .select()
      .from(learningLessons)
      .where(
        and(eq(learningLessons.unitId, unit.id), eq(learningLessons.lifecycleStatus, "published"))
      )
      .orderBy(asc(learningLessons.orderIndex)),
    db
      .select()
      .from(userLessonProgress)
      .where(and(eq(userLessonProgress.userId, user.id), eq(userLessonProgress.unitId, unit.id)))
  ]);

  const progressByLesson = new Map(progressRows.map((p) => [p.lessonId, p]));

  return jsonData(c, {
    unit: {
      id: unit.id,
      slug: unit.slug,
      title: unit.title,
      description: unit.description,
      category: unit.category,
      level: unit.level,
      locale: unit.locale,
      order_index: unit.orderIndex,
      estimated_minutes: unit.estimatedMinutes
    },
    lessons: lessons.map((l) => {
      const p = progressByLesson.get(l.id);
      return {
        id: l.id,
        unit_id: l.unitId,
        slug: l.slug,
        title: l.title,
        summary: l.summary,
        order_index: l.orderIndex,
        estimated_minutes: l.estimatedMinutes,
        user_progress: {
          is_completed: p?.isCompleted ?? false,
          progress_percent: p?.progressPercent ?? 0,
          completed_at: p?.completedAt?.toISOString() ?? null
        }
      };
    }),
    total_lessons: lessons.length
  });
});

learningRoutes.get("/learning/lessons/:id", async (c) => {
  const user = getAuthUser(c);
  const lessonId = parseUuidParam(c.req.param("id"), "id");

  const [lesson] = await db
    .select()
    .from(learningLessons)
    .where(
      and(eq(learningLessons.id, lessonId), eq(learningLessons.lifecycleStatus, "published"))
    )
    .limit(1);

  if (!lesson) {
    throw new AppError("LESSON_NOT_FOUND", 404, "Learning lesson was not found.");
  }

  const [progress] = await db
    .select()
    .from(userLessonProgress)
    .where(and(eq(userLessonProgress.userId, user.id), eq(userLessonProgress.lessonId, lesson.id)))
    .limit(1);

  return jsonData(c, {
    lesson: {
      id: lesson.id,
      unit_id: lesson.unitId,
      slug: lesson.slug,
      title: lesson.title,
      summary: lesson.summary,
      content_markdown: lesson.contentMarkdown,
      order_index: lesson.orderIndex,
      estimated_minutes: lesson.estimatedMinutes
    },
    user_progress: {
      is_completed: progress?.isCompleted ?? false,
      progress_percent: progress?.progressPercent ?? 0,
      completed_at: progress?.completedAt?.toISOString() ?? null
    }
  });
});

learningRoutes.patch("/learning/lessons/:id/progress", async (c) => {
  const user = getAuthUser(c);
  const lessonId = parseUuidParam(c.req.param("id"), "id");
  const body = await parseJsonBody(c, progressPatchSchema);

  const [lesson] = await db
    .select()
    .from(learningLessons)
    .where(eq(learningLessons.id, lessonId))
    .limit(1);
  if (!lesson) {
    throw new AppError("LESSON_NOT_FOUND", 404, "Learning lesson was not found.");
  }

  const now = new Date();
  const [existing] = await db
    .select()
    .from(userLessonProgress)
    .where(and(eq(userLessonProgress.userId, user.id), eq(userLessonProgress.lessonId, lessonId)))
    .limit(1);

  const nextCompleted =
    body.is_completed ??
    (body.progress_percent === 100 ? true : (existing?.isCompleted ?? false));
  const nextPercent =
    body.progress_percent ?? (nextCompleted ? 100 : (existing?.progressPercent ?? 0));
  const completedAt = nextCompleted ? (existing?.completedAt ?? now) : null;

  const [saved] = existing
    ? await db
        .update(userLessonProgress)
        .set({
          isCompleted: nextCompleted,
          progressPercent: nextPercent,
          completedAt,
          updatedAt: now
        })
        .where(eq(userLessonProgress.id, existing.id))
        .returning()
    : await db
        .insert(userLessonProgress)
        .values({
          userId: user.id,
          unitId: lesson.unitId,
          lessonId,
          isCompleted: nextCompleted,
          progressPercent: nextPercent,
          completedAt,
          updatedAt: now
        })
        .returning();

  await recordActivity(user.id);

  return jsonData(c, {
    lesson_id: lessonId,
    unit_id: lesson.unitId,
    is_completed: saved?.isCompleted ?? nextCompleted,
    progress_percent: saved?.progressPercent ?? nextPercent,
    completed_at: saved?.completedAt?.toISOString() ?? null,
    updated_at: saved?.updatedAt.toISOString() ?? now.toISOString()
  });
});

learningRoutes.get("/learning/progress", async (c) => {
  const user = getAuthUser(c);
  const [lessons, lessonProg, resources, bookmarks] = await Promise.all([
    db
      .select({ id: learningLessons.id })
      .from(learningLessons)
      .where(eq(learningLessons.lifecycleStatus, "published")),
    db.select().from(userLessonProgress).where(eq(userLessonProgress.userId, user.id)),
    db
      .select({ id: learningResources.id })
      .from(learningResources)
      .where(eq(learningResources.lifecycleStatus, "published")),
    db.select().from(userLearningBookmarks).where(eq(userLearningBookmarks.userId, user.id))
  ]);

  const completedLessons = lessonProg.filter((p) => p.isCompleted).length;
  const completedResources = bookmarks.filter((b) => b.isCompleted).length;

  return jsonData(c, {
    lessons: {
      total_available: lessons.length,
      completed: completedLessons,
      in_progress: lessonProg.filter((p) => !p.isCompleted && p.progressPercent > 0).length
    },
    resources: {
      total_available: resources.length,
      bookmarked: bookmarks.filter((b) => b.isBookmarked).length,
      completed: completedResources
    }
  });
});

learningRoutes.get("/learning-resources", async (c) => {
  const user = getAuthUser(c);
  const level = parseQueryParam(c, "level");
  const locale = parseQueryParam(c, "locale");
  const format = parseQueryParam(c, "format");
  const q = parseQueryParam(c, "q")?.toLowerCase();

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

learningRoutes.get("/learning-resources/:id", async (c) => {
  const user = getAuthUser(c);
  const resourceId = parseUuidParam(c.req.param("id"), "id");

  const [resource] = await db
    .select()
    .from(learningResources)
    .where(
      and(eq(learningResources.id, resourceId), eq(learningResources.lifecycleStatus, "published"))
    )
    .limit(1);

  if (!resource) {
    throw new AppError("RESOURCE_NOT_FOUND", 404, "Learning resource was not found.");
  }

  const [bm] = await db
    .select()
    .from(userLearningBookmarks)
    .where(
      and(
        eq(userLearningBookmarks.userId, user.id),
        eq(userLearningBookmarks.resourceId, resource.id)
      )
    )
    .limit(1);

  return jsonData(c, {
    resource: {
      id: resource.id,
      title: resource.title,
      provider: resource.provider,
      url: resource.url,
      format: resource.format,
      level: resource.level,
      locale: resource.locale,
      duration_minutes: resource.durationMinutes,
      description: resource.description,
      license_note: resource.licenseNote,
      terms_url: resource.termsUrl,
      is_free: resource.isFree,
      last_checked_at: resource.lastCheckedAt.toISOString(),
      source: resource.source,
      source_version: resource.sourceVersion,
      user_state: {
        is_bookmarked: bm?.isBookmarked ?? false,
        is_completed: bm?.isCompleted ?? false,
        progress_percent: bm?.progressPercent ?? 0,
        completed_at: bm?.completedAt?.toISOString() ?? null
      }
    }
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

  const body = await parseOptionalJsonBody(c, bookmarkPostSchema);
  const requestedState = body?.is_bookmarked;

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
