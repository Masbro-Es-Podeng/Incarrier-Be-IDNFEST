import { sql } from "drizzle-orm";
import {
  boolean,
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
import {
  contentApprovalStatusEnum,
  riasecAttemptStatusEnum,
  riasecDimensionEnum
} from "./enums.js";

export const riasecInstruments = pgTable("riasec_instruments", {
  version: text("version").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  status: contentApprovalStatusEnum("status").default("pending_approval").notNull(),
  scaleMin: integer("scale_min").default(1).notNull(),
  scaleMax: integer("scale_max").default(5).notNull(),
  expectedItemCount: integer("expected_item_count").default(18).notNull(),
  itemsPerDimension: integer("items_per_dimension").default(3).notNull(),
  source: text("source"),
  licenseNote: text("license_note"),
  disclaimer: text("disclaimer"),
  createdBy: text("created_by"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

export const riasecItems = pgTable(
  "riasec_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    instrumentVersion: text("instrument_version")
      .notNull()
      .references(() => riasecInstruments.version, { onDelete: "cascade" }),
    itemOrder: integer("item_order").notNull(),
    dimension: riasecDimensionEnum("dimension").notNull(),
    text: text("text").notNull(),
    reverseScored: boolean("reverse_scored").default(false).notNull(),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("riasec_items_version_order_uq").on(table.instrumentVersion, table.itemOrder),
    index("riasec_items_version_idx").on(table.instrumentVersion)
  ]
);

export type RiasecScoreRecord = {
  raw: number;
  max_raw: number;
  normalized: number;
  item_count: number;
};

export type RiasecTieIndicators = {
  top_dimensions: string[];
  tied_top: string[];
  near_ties: Array<{ dimensions: string[]; difference: number }>;
  proximity_threshold: number;
};

export const riasecAttempts = pgTable(
  "riasec_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    instrumentVersion: text("instrument_version")
      .notNull()
      .references(() => riasecInstruments.version, { onDelete: "restrict" }),
    attemptNumber: integer("attempt_number").notNull(),
    status: riasecAttemptStatusEnum("status").default("in_progress").notNull(),
    answersJson: jsonb("answers_json").$type<Record<string, number>>().default({}).notNull(),
    scoresJson: jsonb("scores_json").$type<Record<string, RiasecScoreRecord> | null>(),
    topCode: text("top_code"),
    tieIndicatorsJson: jsonb("tie_indicators_json").$type<RiasecTieIndicators | null>(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
  },
  (table) => [
    uniqueIndex("riasec_attempts_user_version_number_uq").on(
      table.userId,
      table.instrumentVersion,
      table.attemptNumber
    ),
    uniqueIndex("riasec_attempts_one_active_draft_uq")
      .on(table.userId, table.instrumentVersion)
      .where(sql`status = 'in_progress'`),
    index("riasec_attempts_user_idx").on(table.userId, table.status)
  ]
);
