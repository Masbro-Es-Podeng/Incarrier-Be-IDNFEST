import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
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
import { user } from "./auth.js";
import { careerCatalog, skills } from "./career.js";
import {
  evidenceTypeEnum,
  roadmapItemStatusEnum,
  roadmapPlanStatusEnum,
  skillProgressStatusEnum
} from "./enums.js";
import { learningResources } from "./resources.js";

export const userSkillProgress = pgTable(
  "user_skill_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    status: skillProgressStatusEnum("status").default("todo").notNull(),
    selfRating: integer("self_rating"),
    isSelfReported: boolean("is_self_reported").default(false).notNull(),
    evidenceNote: text("evidence_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    unique("user_skill_progress_user_skill_uq").on(table.userId, table.skillId),
    check("user_skill_progress_self_rating_check", sql`self_rating is null or (self_rating >= 1 and self_rating <= 5)`),
    index("user_skill_progress_user_idx").on(table.userId)
  ]
);

export const userSkillEvidence = pgTable(
  "user_skill_evidence",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    evidenceType: evidenceTypeEnum("evidence_type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    occurredOn: date("occurred_on"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index("user_skill_evidence_user_skill_idx").on(table.userId, table.skillId)]
);

export const roadmapPlans = pgTable(
  "roadmap_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    careerId: uuid("career_id")
      .notNull()
      .references(() => careerCatalog.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    status: roadmapPlanStatusEnum("status").default("active").notNull(),
    snapshotJson: jsonb("snapshot_json").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("roadmap_plans_one_active_per_career_uq")
      .on(table.userId, table.careerId)
      .where(sql`status = 'active'`),
    index("roadmap_plans_user_idx").on(table.userId)
  ]
);

export const roadmapItems = pgTable(
  "roadmap_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => roadmapPlans.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id").references(() => skills.id, { onDelete: "set null" }),
    resourceId: uuid("resource_id").references(() => learningResources.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description"),
    itemType: text("item_type").default("learning").notNull(),
    status: roadmapItemStatusEnum("status").default("todo").notNull(),
    orderIndex: integer("order_index").notNull(),
    prerequisiteSkillId: uuid("prerequisite_skill_id").references(() => skills.id, {
      onDelete: "set null"
    }),
    rationale: text("rationale"),
    timeEstimateMinutes: integer("time_estimate_minutes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index("roadmap_items_plan_order_idx").on(table.planId, table.orderIndex),
    index("roadmap_items_user_idx").on(table.userId)
  ]
);
