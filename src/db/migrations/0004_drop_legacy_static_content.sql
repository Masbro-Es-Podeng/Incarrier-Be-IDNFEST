-- Separate migration removing legacy static content tables, static question bank,
-- and obsolete RIASEC/career/preparation schema per ADR-015.
-- Execute only after verifying no active data requires preservation and creating a backup.

ALTER TABLE "interview_sessions" DROP CONSTRAINT IF EXISTS "interview_sessions_career_id_career_catalog_id_fk";--> statement-breakpoint
ALTER TABLE "interview_sessions" DROP COLUMN IF EXISTS "career_id";--> statement-breakpoint
ALTER TABLE "interview_sessions" DROP COLUMN IF EXISTS "career_slug";--> statement-breakpoint
ALTER TABLE "interview_turns" DROP CONSTRAINT IF EXISTS "interview_turns_question_id_question_bank_id_fk";--> statement-breakpoint
ALTER TABLE "interview_turns" DROP COLUMN IF EXISTS "question_id";--> statement-breakpoint

DROP TABLE IF EXISTS "learning_activity_attempts";--> statement-breakpoint
DROP TABLE IF EXISTS "learning_lesson_runs";--> statement-breakpoint
DROP TABLE IF EXISTS "user_lesson_progress";--> statement-breakpoint
DROP TABLE IF EXISTS "user_learning_bookmarks";--> statement-breakpoint
DROP TABLE IF EXISTS "learning_lessons";--> statement-breakpoint
DROP TABLE IF EXISTS "learning_units";--> statement-breakpoint
DROP TABLE IF EXISTS "preparation_steps";--> statement-breakpoint
DROP TABLE IF EXISTS "preparation_runs";--> statement-breakpoint
DROP TABLE IF EXISTS "personalization_snapshots";--> statement-breakpoint
DROP TABLE IF EXISTS "riasec_attempts";--> statement-breakpoint
DROP TABLE IF EXISTS "riasec_items";--> statement-breakpoint
DROP TABLE IF EXISTS "riasec_instruments";--> statement-breakpoint
DROP TABLE IF EXISTS "roadmap_items";--> statement-breakpoint
DROP TABLE IF EXISTS "roadmap_plans";--> statement-breakpoint
DROP TABLE IF EXISTS "user_skill_evidence";--> statement-breakpoint
DROP TABLE IF EXISTS "user_skill_progress";--> statement-breakpoint
DROP TABLE IF EXISTS "career_recommendations";--> statement-breakpoint
DROP TABLE IF EXISTS "career_recommendation_runs";--> statement-breakpoint
DROP TABLE IF EXISTS "user_target_careers";--> statement-breakpoint
DROP TABLE IF EXISTS "user_career_preferences";--> statement-breakpoint
DROP TABLE IF EXISTS "career_skills";--> statement-breakpoint
DROP TABLE IF EXISTS "learning_resources";--> statement-breakpoint
DROP TABLE IF EXISTS "question_bank";--> statement-breakpoint
DROP TABLE IF EXISTS "career_catalog";--> statement-breakpoint
DROP TABLE IF EXISTS "skills";--> statement-breakpoint

DROP TYPE IF EXISTS "public"."riasec_dimension";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."riasec_attempt_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."recommendation_run_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."skill_progress_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."evidence_type";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."roadmap_plan_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."roadmap_item_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."resource_format";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."resource_level";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."preparation_run_status";--> statement-breakpoint
DROP TYPE IF EXISTS "public"."preparation_step_status";
