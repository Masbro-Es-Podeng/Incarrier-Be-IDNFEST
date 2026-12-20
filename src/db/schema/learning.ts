import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { user } from "./auth.js";
import { lifecycleStatusEnum, resourceLevelEnum } from "./enums.js";
import { learningResources } from "./resources.js";

export const learningUnits = pgTable(
  "learning_units",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description"),
    category: text("category").default("interview_fundamentals").notNull(),
    level: resourceLevelEnum("level").default("all").notNull(),
    locale: text("locale").default("id-ID").notNull(),
    orderIndex: integer("order_index").default(1).notNull(),
    estimatedMinutes: integer("estimated_minutes"),
    lifecycleStatus: lifecycleStatusEnum("lifecycle_status").default("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index("learning_units_locale_status_idx").on(table.locale, table.lifecycleStatus),
    index("learning_units_order_idx").on(table.orderIndex)
  ]
);

export const learningLessons = pgTable(
  "learning_lessons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => learningUnits.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    contentMarkdown: text("content_markdown").notNull(),
    orderIndex: integer("order_index").default(1).notNull(),
    estimatedMinutes: integer("estimated_minutes"),
    lifecycleStatus: lifecycleStatusEnum("lifecycle_status").default("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    unique("learning_lessons_unit_slug_uq").on(table.unitId, table.slug),
    unique("learning_lessons_unit_order_uq").on(table.unitId, table.orderIndex),
    index("learning_lessons_unit_idx").on(table.unitId, table.orderIndex)
  ]
);

export const userLessonProgress = pgTable(
  "user_lesson_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => learningUnits.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => learningLessons.id, { onDelete: "cascade" }),
    isCompleted: boolean("is_completed").default(false).notNull(),
    progressPercent: integer("progress_percent").default(0).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    unique("user_lesson_progress_user_lesson_uq").on(table.userId, table.lessonId),
    check(
      "user_lesson_progress_percent_check",
      sql`progress_percent >= 0 and progress_percent <= 100`
    ),
    index("user_lesson_progress_user_unit_idx").on(table.userId, table.unitId)
  ]
);

export const userLearningBookmarks = pgTable(
  "user_learning_bookmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => learningResources.id, { onDelete: "cascade" }),
    isBookmarked: boolean("is_bookmarked").default(true).notNull(),
    isCompleted: boolean("is_completed").default(false).notNull(),
    progressPercent: integer("progress_percent").default(0).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    unique("user_learning_bookmarks_user_resource_uq").on(table.userId, table.resourceId),
    check(
      "user_learning_bookmarks_progress_check",
      sql`progress_percent >= 0 and progress_percent <= 100`
    ),
    index("user_learning_bookmarks_user_idx").on(table.userId)
  ]
);

/* ------------------------------------------------------------------ */
/* Universal Interview Learning Path (konten milik BE, versi terkunci) */
/* ------------------------------------------------------------------ */

export const learningLessonRuns = pgTable(
  "learning_lesson_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    lessonKey: text("lesson_key").notNull(),
    worldKey: text("world_key").notNull(),
    contentVersion: text("content_version").notNull(),
    lessonVersion: integer("lesson_version").notNull(),
    runNumber: integer("run_number").notNull(),
    status: text("status").default("in_progress").notNull(),
    lastActivityKey: text("last_activity_key"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    unique("learning_lesson_runs_user_lesson_run_uq").on(
      table.userId,
      table.lessonKey,
      table.runNumber
    ),
    check(
      "learning_lesson_runs_status_check",
      sql`status in ('in_progress', 'completed')`
    ),
    check("learning_lesson_runs_run_number_check", sql`run_number >= 1`),
    index("learning_lesson_runs_user_status_idx").on(table.userId, table.status),
    index("learning_lesson_runs_user_lesson_idx").on(table.userId, table.lessonKey),
    index("learning_lesson_runs_user_updated_idx").on(table.userId, table.updatedAt)
  ]
);

export const learningActivityAttempts = pgTable(
  "learning_activity_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => learningLessonRuns.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    activityKey: text("activity_key").notNull(),
    activityType: text("activity_type").notNull(),
    attemptNumber: integer("attempt_number").notNull(),
    response: jsonb("response").$type<Record<string, unknown>>().default({}).notNull(),
    isCorrect: boolean("is_correct"),
    score: integer("score"),
    maxScore: integer("max_score"),
    idempotencyKey: text("idempotency_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("learning_activity_attempts_run_activity_number_uq").on(
      table.runId,
      table.activityKey,
      table.attemptNumber
    ),
    uniqueIndex("learning_activity_attempts_run_activity_idempotency_uq").on(
      table.runId,
      table.activityKey,
      table.idempotencyKey
    ),
    check(
      "learning_activity_attempts_score_check",
      sql`score is null or (score >= 0 and score <= 100)`
    ),
    check("learning_activity_attempts_attempt_number_check", sql`attempt_number >= 1`),
    index("learning_activity_attempts_user_created_idx").on(table.userId, table.createdAt),
    index("learning_activity_attempts_run_activity_idx").on(table.runId, table.activityKey)
  ]
);
