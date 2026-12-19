import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { user } from "./auth.js";
import { learningResources } from "./resources.js";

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
