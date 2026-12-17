import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import {
  lifecycleStatusEnum,
  recommendationRunStatusEnum
} from "./enums.js";

export const skills = pgTable("skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category"),
  description: text("description"),
  locale: text("locale").default("id-ID").notNull(),
  source: text("source").notNull(),
  sourceUrl: text("source_url"),
  sourceVersion: text("source_version").notNull(),
  licenseNote: text("license_note"),
  provenanceJson: jsonb("provenance_json").$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

export const careerCatalog = pgTable(
  "career_catalog",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    field: text("field").notNull(),
    description: text("description").notNull(),
    tasksJson: jsonb("tasks_json").$type<string[]>().default([]).notNull(),
    educationPathsJson: jsonb("education_paths_json").$type<string[]>().default([]).notNull(),
    riasecTagsJson: jsonb("riasec_tags_json").$type<Record<string, number>>().default({}).notNull(),
    fieldTagsJson: jsonb("field_tags_json").$type<string[]>().default([]).notNull(),
    experienceLevelsJson: jsonb("experience_levels_json").$type<string[]>().default([]).notNull(),
    locale: text("locale").default("id-ID").notNull(),
    source: text("source").notNull(),
    sourceUrl: text("source_url"),
    sourceVersion: text("source_version").notNull(),
    licenseNote: text("license_note"),
    isOfficial: boolean("is_official").default(false).notNull(),
    provenanceJson: jsonb("provenance_json").$type<Record<string, unknown>>().default({}).notNull(),
    salaryNote: text("salary_note").notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lifecycleStatus: lifecycleStatusEnum("lifecycle_status").default("published").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index("career_catalog_locale_status_idx").on(table.locale, table.lifecycleStatus),
    index("career_catalog_title_idx").on(table.title)
  ]
);

export const careerSkills = pgTable(
  "career_skills",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    careerId: uuid("career_id")
      .notNull()
      .references(() => careerCatalog.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "restrict" }),
    isCore: boolean("is_core").default(true).notNull(),
    importanceLevel: integer("importance_level"),
    expectedLevel: integer("expected_level"),
    sortOrder: integer("sort_order").default(0).notNull(),
    source: text("source").notNull(),
    sourceVersion: text("source_version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    unique("career_skills_career_skill_uq").on(table.careerId, table.skillId),
    index("career_skills_career_idx").on(table.careerId)
  ]
);

export const userCareerPreferences = pgTable("user_career_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  interestsJson: jsonb("interests_json").$type<string[]>().default([]).notNull(),
  preferredFieldsJson: jsonb("preferred_fields_json").$type<string[]>().default([]).notNull(),
  weightsJson: jsonb("weights_json").$type<Record<string, number>>().default({}).notNull(),
  locale: text("locale"),
  location: text("location"),
  excludeCareerSlugsJson: jsonb("exclude_career_slugs_json").$type<string[]>().default([]).notNull(),
  hiddenCareerSlugsJson: jsonb("hidden_career_slugs_json").$type<string[]>().default([]).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

export const userTargetCareers = pgTable(
  "user_target_careers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    careerId: uuid("career_id")
      .notNull()
      .references(() => careerCatalog.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    unique("user_target_careers_user_career_uq").on(table.userId, table.careerId),
    index("user_target_careers_user_idx").on(table.userId)
  ]
);

export const careerRecommendationRuns = pgTable(
  "career_recommendation_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: recommendationRunStatusEnum("status").default("completed").notNull(),
    algorithmVersion: text("algorithm_version").notNull(),
    inputSnapshotJson: jsonb("input_snapshot_json").$type<Record<string, unknown>>().default({}).notNull(),
    generatedAt: timestamp("generated_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index("career_recommendation_runs_user_idx").on(table.userId, table.createdAt)]
);

export const careerRecommendations = pgTable(
  "career_recommendations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => careerRecommendationRuns.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    careerId: uuid("career_id")
      .notNull()
      .references(() => careerCatalog.id, { onDelete: "restrict" }),
    rank: integer("rank").notNull(),
    relevanceScore: real("relevance_score").notNull(),
    reasonCodesJson: jsonb("reason_codes_json").$type<string[]>().default([]).notNull(),
    factorsJson: jsonb("factors_json").$type<Record<string, unknown>>().default({}).notNull(),
    unknownsJson: jsonb("unknowns_json").$type<string[]>().default([]).notNull(),
    hiddenAt: timestamp("hidden_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("career_recommendations_run_career_uq").on(table.runId, table.careerId),
    index("career_recommendations_user_idx").on(table.userId, table.runId)
  ]
);
