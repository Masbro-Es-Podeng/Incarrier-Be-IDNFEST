import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { preparationRunStatusEnum, preparationStepStatusEnum } from "./enums.js";
import { riasecAttempts } from "./riasec.js";

export const personalizationSnapshots = pgTable(
  "personalization_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    riasecAttemptId: uuid("riasec_attempt_id").references(() => riasecAttempts.id, {
      onDelete: "set null"
    }),
    algorithmVersion: text("algorithm_version").notNull(),
    contextJson: jsonb("context_json").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index("personalization_snapshots_user_idx").on(table.userId, table.createdAt)]
);

export const preparationRuns = pgTable(
  "preparation_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: preparationRunStatusEnum("status").default("pending").notNull(),
    contextFingerprint: text("context_fingerprint").notNull(),
    contextSnapshotJson: jsonb("context_snapshot_json")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    personalizationSnapshotId: uuid("personalization_snapshot_id").references(
      () => personalizationSnapshots.id,
      { onDelete: "set null" }
    ),
    idempotencyKey: text("idempotency_key"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    errorCode: text("error_code"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("preparation_runs_user_idempotency_uq").on(table.userId, table.idempotencyKey),
    index("preparation_runs_user_idx").on(table.userId, table.createdAt)
  ]
);

export const preparationSteps = pgTable(
  "preparation_steps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => preparationRuns.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    stepKey: text("step_key").notNull(),
    stepOrder: integer("step_order").notNull(),
    status: preparationStepStatusEnum("status").default("pending").notNull(),
    progressMetadataJson: jsonb("progress_metadata_json")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    retryCount: integer("retry_count").default(0).notNull(),
    errorCode: text("error_code"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("preparation_steps_run_key_uq").on(table.runId, table.stepKey),
    index("preparation_steps_run_idx").on(table.runId, table.stepOrder),
    index("preparation_steps_user_idx").on(table.userId)
  ]
);
