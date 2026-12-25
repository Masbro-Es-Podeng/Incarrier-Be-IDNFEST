import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { interviewReports, interviewSessions, interviewTargets } from "./interview.js";

export type LearningPathTestOptionSnapshot = {
  option_id: string;
  text: string;
};

export type LearningPathTestItemSnapshot = {
  item_id: string;
  test_type: "multiple_choice" | "error_spotting" | "star_scenario";
  target_dimension: string;
  difficulty: "entry" | "junior" | "intermediate" | "senior";
  prompt: string;
  context_excerpt: string | null;
  options: LearningPathTestOptionSnapshot[];
  /** Stored server-side only; stripped before sending to FE. */
  correct_option_id: string | null;
  explanation: string;
  expected_elements: string[];
  points: number;
};

export type LearningPathModuleSnapshot = {
  module_id: string;
  order: number;
  title: string;
  target_dimension: string;
  priority: "high" | "medium" | "low";
  objective: string;
  estimated_minutes: number;
  pass_threshold_score: number;
  practice_tips: string[];
  test_items: LearningPathTestItemSnapshot[];
};

export type LearningPathSubmissionSnapshot = {
  item_id: string;
  selected_option_id: string | null;
  answer_text: string | null;
  time_spent_seconds: number | null;
};

/**
 * AI-generated Personalized Learning Path snapshot (ADR-005, ADR-007, ADR-015).
 * Generated exclusively from actual evaluated interview evidence via AI service.
 * Answer keys and answerKeyToken are kept server-side and never exposed to clients.
 */
export const learningPaths = pgTable(
  "learning_paths",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    targetId: uuid("target_id")
      .notNull()
      .references(() => interviewTargets.id, { onDelete: "cascade" }),
    sourceSessionId: uuid("source_session_id").references(() => interviewSessions.id, {
      onDelete: "set null"
    }),
    sourceReportId: uuid("source_report_id").references(() => interviewReports.id, {
      onDelete: "set null"
    }),
    aiPathId: text("ai_path_id").notNull(),
    status: text("status").default("active").notNull(),
    targetRole: text("target_role").notNull(),
    experienceLevel: text("experience_level").notNull(),
    locale: text("locale").default("id-ID").notNull(),
    summary: text("summary").notNull(),
    focusDimensionsJson: jsonb("focus_dimensions_json").$type<string[]>().default([]).notNull(),
    estimatedTotalMinutes: integer("estimated_total_minutes").notNull(),
    modulesSnapshotJson: jsonb("modules_snapshot_json")
      .$type<LearningPathModuleSnapshot[]>()
      .default([])
      .notNull(),
    answerKeyToken: text("answer_key_token"),
    evidenceSummaryJson: jsonb("evidence_summary_json")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    source: text("source").default("ai_service").notNull(),
    modelManifestVersion: text("model_manifest_version"),
    rubricVersion: text("rubric_version"),
    promptVersion: text("prompt_version"),
    idempotencyKey: text("idempotency_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    check("learning_paths_status_check", sql`status in ('active', 'superseded')`),
    check("learning_paths_estimated_minutes_check", sql`estimated_total_minutes >= 0`),
    uniqueIndex("learning_paths_user_idempotency_uq").on(table.userId, table.idempotencyKey),
    uniqueIndex("learning_paths_one_active_per_user_target_uq")
      .on(table.userId, table.targetId)
      .where(sql`status = 'active'`),
    index("learning_paths_user_target_status_idx").on(
      table.userId,
      table.targetId,
      table.status,
      table.createdAt
    ),
    index("learning_paths_user_created_idx").on(table.userId, table.createdAt)
  ]
);

/**
 * Graded practice test attempts on a personalized learning path module (ADR-007).
 */
export const learningPathModuleAttempts = pgTable(
  "learning_path_module_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    pathId: uuid("path_id")
      .notNull()
      .references(() => learningPaths.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    moduleId: text("module_id").notNull(),
    attemptNumber: integer("attempt_number").notNull(),
    submissionsJson: jsonb("submissions_json")
      .$type<LearningPathSubmissionSnapshot[]>()
      .default([])
      .notNull(),
    resultJson: jsonb("result_json").$type<Record<string, unknown>>().default({}).notNull(),
    earnedPoints: real("earned_points").notNull(),
    maxPoints: integer("max_points").notNull(),
    scorePercentage: real("score_percentage").notNull(),
    passed: boolean("passed").notNull(),
    idempotencyKey: text("idempotency_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("learning_path_module_attempts_path_module_num_uq").on(
      table.pathId,
      table.moduleId,
      table.attemptNumber
    ),
    uniqueIndex("learning_path_module_attempts_user_idempotency_uq").on(
      table.userId,
      table.idempotencyKey
    ),
    check(
      "learning_path_module_attempts_score_check",
      sql`score_percentage >= 0 and score_percentage <= 100`
    ),
    check("learning_path_module_attempts_attempt_number_check", sql`attempt_number >= 1`),
    index("learning_path_module_attempts_path_module_idx").on(table.pathId, table.moduleId),
    index("learning_path_module_attempts_user_created_idx").on(table.userId, table.createdAt)
  ]
);
