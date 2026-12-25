import { sql } from "drizzle-orm";
import {
  boolean,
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
import { consentTypeEnum, userCategoryEnum, experienceLevelEnum } from "./enums.js";

export const userProfiles = pgTable("user_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  userCategory: userCategoryEnum("user_category"),
  experienceLevel: experienceLevelEnum("experience_level"),
  educationContext: text("education_context"),
  major: text("major"),
  workExperience: text("work_experience"),
  organizationExperience: text("organization_experience"),
  projectExperience: text("project_experience"),
  highlightedSkills: jsonb("highlighted_skills").$type<string[]>().default([]).notNull(),
  fieldOfInterest: jsonb("field_of_interest").$type<string[]>().default([]).notNull(),
  targetRole: text("target_role"),
  careerGoals: text("career_goals"),
  preferredLocale: text("preferred_locale").default("id-ID").notNull(),
  location: text("location"),
  onboardingStep: text("onboarding_step"),
  onboardingCompletedAt: timestamp("onboarding_completed_at", { withTimezone: true }),
  /**
   * @deprecated T-16 legacy pre-ADR-015 column (no longer written by BE/FE).
   * Preserved non-destructively (BLOCKED_PENDING_APPROVAL for staging/production DROP COLUMN).
   */
  preparationCompletedAt: timestamp("preparation_completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

export const userConsents = pgTable(
  "user_consents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    consentType: consentTypeEnum("consent_type").notNull(),
    granted: boolean("granted").notNull(),
    policyVersion: text("policy_version").notNull(),
    source: text("source").default("user").notNull(),
    grantedAt: timestamp("granted_at", { withTimezone: true }).defaultNow().notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("user_consents_one_active_per_type_uq")
      .on(table.userId, table.consentType)
      .where(sql`revoked_at is null`),
    index("user_consents_user_type_idx").on(table.userId, table.consentType)
  ]
);

export const userSettings = pgTable("user_settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  locale: text("locale").default("id-ID").notNull(),
  subtitleEnabled: boolean("subtitle_enabled").default(true).notNull(),
  voiceRate: integer("voice_rate").default(100).notNull(),
  voiceVolume: integer("voice_volume").default(100).notNull(),
  inputMethod: text("input_method").default("text").notNull(),
  fontSize: text("font_size").default("medium").notNull(),
  contrastMode: text("contrast_mode").default("normal").notNull(),
  reducedMotion: boolean("reduced_motion").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});

export const userActivityDays = pgTable(
  "user_activity_days",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    activityDate: date("activity_date").notNull(),
    activityCount: integer("activity_count").default(0).notNull(),
    firstActivityAt: timestamp("first_activity_at", { withTimezone: true }).defaultNow().notNull(),
    lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    unique("user_activity_days_user_date_uq").on(table.userId, table.activityDate),
    index("user_activity_days_user_date_idx").on(table.userId, table.activityDate)
  ]
);
