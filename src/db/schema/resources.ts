import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid
} from "drizzle-orm/pg-core";
import { careerCatalog, skills } from "./career.js";
import { lifecycleStatusEnum, resourceFormatEnum, resourceLevelEnum } from "./enums.js";

export const learningResources = pgTable(
  "learning_resources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    provider: text("provider").notNull(),
    url: text("url").notNull(),
    format: resourceFormatEnum("format").notNull(),
    level: resourceLevelEnum("level").notNull(),
    locale: text("locale").default("id-ID").notNull(),
    durationMinutes: integer("duration_minutes"),
    description: text("description"),
    licenseNote: text("license_note").notNull(),
    termsUrl: text("terms_url"),
    isFree: boolean("is_free"),
    skillId: uuid("skill_id").references(() => skills.id, { onDelete: "set null" }),
    careerId: uuid("career_id").references(() => careerCatalog.id, { onDelete: "set null" }),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }).notNull(),
    lifecycleStatus: lifecycleStatusEnum("lifecycle_status").default("published").notNull(),
    source: text("source").notNull(),
    sourceVersion: text("source_version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index("learning_resources_skill_idx").on(table.skillId),
    index("learning_resources_locale_status_idx").on(table.locale, table.lifecycleStatus),
    index("learning_resources_level_idx").on(table.level)
  ]
);
