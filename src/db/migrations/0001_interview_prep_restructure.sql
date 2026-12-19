CREATE TYPE "public"."interview_speaker" AS ENUM('interviewer', 'candidate', 'system');--> statement-breakpoint
CREATE TYPE "public"."interview_type" AS ENUM('general', 'hr', 'behavioral', 'technical', 'case_study', 'mixed');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('pending', 'processing', 'completed', 'failed');--> statement-breakpoint
ALTER TYPE "public"."interview_session_status" ADD VALUE 'cancelled';--> statement-breakpoint
ALTER TYPE "public"."interview_session_status" ADD VALUE 'failed';--> statement-breakpoint
ALTER TYPE "public"."interview_turn_status" ADD VALUE 'failed';--> statement-breakpoint
CREATE TABLE "learning_lessons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unit_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"content_markdown" text NOT NULL,
	"order_index" integer DEFAULT 1 NOT NULL,
	"estimated_minutes" integer,
	"lifecycle_status" "lifecycle_status" DEFAULT 'published' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_lessons_unit_slug_uq" UNIQUE("unit_id","slug"),
	CONSTRAINT "learning_lessons_unit_order_uq" UNIQUE("unit_id","order_index")
);
--> statement-breakpoint
CREATE TABLE "learning_units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text DEFAULT 'interview_fundamentals' NOT NULL,
	"level" "resource_level" DEFAULT 'all' NOT NULL,
	"locale" text DEFAULT 'id-ID' NOT NULL,
	"order_index" integer DEFAULT 1 NOT NULL,
	"estimated_minutes" integer,
	"lifecycle_status" "lifecycle_status" DEFAULT 'published' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_units_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "user_lesson_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"unit_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"is_completed" boolean DEFAULT false NOT NULL,
	"progress_percent" integer DEFAULT 0 NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_lesson_progress_user_lesson_uq" UNIQUE("user_id","lesson_id"),
	CONSTRAINT "user_lesson_progress_percent_check" CHECK (progress_percent >= 0 and progress_percent <= 100)
);
--> statement-breakpoint
CREATE TABLE "interview_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"target_role" text NOT NULL,
	"status" "report_status" DEFAULT 'pending' NOT NULL,
	"overall_score" real,
	"dimension_scores_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"strengths_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"weaknesses_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"improvement_suggestions_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"summary_text" text,
	"star_analysis_json" jsonb,
	"evidence_highlights_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"evaluation_version" text,
	"rubric_version" text,
	"model_manifest_version" text,
	"source" text DEFAULT 'ai_service' NOT NULL,
	"generated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "interview_reports_session_id_unique" UNIQUE("session_id"),
	CONSTRAINT "interview_reports_overall_score_check" CHECK (overall_score is null or (overall_score >= 0 and overall_score <= 100))
);
--> statement-breakpoint
CREATE TABLE "interview_targets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"target_role" text NOT NULL,
	"company_name" text,
	"job_description" text,
	"experience_level" "experience_level" DEFAULT 'beginner' NOT NULL,
	"interview_language" text DEFAULT 'id-ID' NOT NULL,
	"interview_type" "interview_type" DEFAULT 'general' NOT NULL,
	"additional_context" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "interview_sessions" DROP CONSTRAINT "interview_sessions_total_questions_check";--> statement-breakpoint
ALTER TABLE "interview_sessions" DROP CONSTRAINT "interview_sessions_career_id_career_catalog_id_fk";
--> statement-breakpoint
ALTER TABLE "interview_turns" DROP CONSTRAINT "interview_turns_question_id_question_bank_id_fk";
--> statement-breakpoint
ALTER TABLE "interview_sessions" ALTER COLUMN "career_slug" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "interview_sessions" ALTER COLUMN "rubric_version" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "interview_turns" ALTER COLUMN "question_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "interview_turns" ALTER COLUMN "question_version" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "interview_turns" ALTER COLUMN "question_type" SET DEFAULT 'experience';--> statement-breakpoint
ALTER TABLE "interview_turns" ALTER COLUMN "level" SET DEFAULT 'entry';--> statement-breakpoint
ALTER TABLE "turn_evaluations" ALTER COLUMN "rubric_version" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "major" text;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "work_experience" text;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "organization_experience" text;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "project_experience" text;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD COLUMN "highlighted_skills" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD COLUMN "interview_target_id" uuid;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD COLUMN "company_name" text;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD COLUMN "job_description" text;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD COLUMN "interview_type" "interview_type" DEFAULT 'general' NOT NULL;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD COLUMN "additional_context" text;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD COLUMN "cancelled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD COLUMN "failed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD COLUMN "failure_reason" text;--> statement-breakpoint
ALTER TABLE "interview_turns" ADD COLUMN "speaker" "interview_speaker" DEFAULT 'interviewer' NOT NULL;--> statement-breakpoint
ALTER TABLE "interview_turns" ADD COLUMN "is_follow_up" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "interview_turns" ADD COLUMN "parent_turn_id" uuid;--> statement-breakpoint
ALTER TABLE "interview_turns" ADD COLUMN "integration_metadata_json" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "interview_turns" ADD COLUMN "error_code" text;--> statement-breakpoint
ALTER TABLE "turn_evaluations" ADD COLUMN "strengths_json" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "turn_evaluations" ADD COLUMN "weaknesses_json" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "turn_evaluations" ADD COLUMN "star_analysis_json" jsonb;--> statement-breakpoint
ALTER TABLE "turn_evaluations" ADD COLUMN "evaluation_version" text;--> statement-breakpoint
ALTER TABLE "learning_lessons" ADD CONSTRAINT "learning_lessons_unit_id_learning_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."learning_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_lesson_progress" ADD CONSTRAINT "user_lesson_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_lesson_progress" ADD CONSTRAINT "user_lesson_progress_unit_id_learning_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."learning_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_lesson_progress" ADD CONSTRAINT "user_lesson_progress_lesson_id_learning_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."learning_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_reports" ADD CONSTRAINT "interview_reports_session_id_interview_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."interview_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_reports" ADD CONSTRAINT "interview_reports_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_targets" ADD CONSTRAINT "interview_targets_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "learning_lessons_unit_idx" ON "learning_lessons" USING btree ("unit_id","order_index");--> statement-breakpoint
CREATE INDEX "learning_units_locale_status_idx" ON "learning_units" USING btree ("locale","lifecycle_status");--> statement-breakpoint
CREATE INDEX "learning_units_order_idx" ON "learning_units" USING btree ("order_index");--> statement-breakpoint
CREATE INDEX "user_lesson_progress_user_unit_idx" ON "user_lesson_progress" USING btree ("user_id","unit_id");--> statement-breakpoint
CREATE INDEX "interview_reports_user_idx" ON "interview_reports" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "interview_targets_user_idx" ON "interview_targets" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_interview_target_id_interview_targets_id_fk" FOREIGN KEY ("interview_target_id") REFERENCES "public"."interview_targets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_career_id_career_catalog_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."career_catalog"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_turns" ADD CONSTRAINT "interview_turns_question_id_question_bank_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question_bank"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "interview_sessions_user_status_idx" ON "interview_sessions" USING btree ("user_id","status");--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_total_questions_check" CHECK (total_questions >= 1 and total_questions <= 30);