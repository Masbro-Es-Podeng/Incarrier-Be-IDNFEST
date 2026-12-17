CREATE TYPE "public"."attempt_status" AS ENUM('draft', 'evaluating', 'evaluated', 'evaluation_failed');--> statement-breakpoint
CREATE TYPE "public"."consent_type" AS ENUM('microphone', 'camera', 'analytics', 'research', 'audio_storage');--> statement-breakpoint
CREATE TYPE "public"."content_approval_status" AS ENUM('pending_approval', 'approved', 'retired', 'test_fixture');--> statement-breakpoint
CREATE TYPE "public"."evaluation_dimension" AS ENUM('SITUATION', 'TASK', 'ACTION', 'RESULT', 'RELEVANCE', 'COMMUNICATION_CLARITY');--> statement-breakpoint
CREATE TYPE "public"."evaluation_status" AS ENUM('SUFFICIENT', 'INSUFFICIENT_EVIDENCE');--> statement-breakpoint
CREATE TYPE "public"."evidence_status" AS ENUM('EVIDENCE_FOUND', 'NOT_MENTIONED', 'AMBIGUOUS', 'NOT_APPLICABLE');--> statement-breakpoint
CREATE TYPE "public"."evidence_type" AS ENUM('project', 'pkl', 'organization', 'task', 'portfolio', 'other');--> statement-breakpoint
CREATE TYPE "public"."experience_level" AS ENUM('none', 'beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."interview_modality" AS ENUM('voice', 'text');--> statement-breakpoint
CREATE TYPE "public"."interview_session_status" AS ENUM('created', 'in_progress', 'paused', 'completed');--> statement-breakpoint
CREATE TYPE "public"."interview_turn_status" AS ENUM('pending', 'evaluating', 'evaluated');--> statement-breakpoint
CREATE TYPE "public"."lifecycle_status" AS ENUM('draft', 'review', 'approved', 'published', 'retired');--> statement-breakpoint
CREATE TYPE "public"."manifest_type" AS ENUM('evidence_extraction', 'stt', 'embedding', 'llm', 'tts');--> statement-breakpoint
CREATE TYPE "public"."preparation_run_status" AS ENUM('pending', 'processing', 'completed', 'partial', 'failed');--> statement-breakpoint
CREATE TYPE "public"."preparation_step_status" AS ENUM('pending', 'processing', 'completed', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."question_level" AS ENUM('entry', 'junior', 'intermediate', 'senior');--> statement-breakpoint
CREATE TYPE "public"."question_type" AS ENUM('introduction', 'motivation', 'experience', 'problem_solving', 'collaboration', 'communication', 'ethics_safety', 'situational');--> statement-breakpoint
CREATE TYPE "public"."recommendation_run_status" AS ENUM('completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."resource_format" AS ENUM('article', 'video', 'course', 'documentation', 'tutorial', 'book', 'other');--> statement-breakpoint
CREATE TYPE "public"."resource_level" AS ENUM('beginner', 'intermediate', 'advanced', 'all');--> statement-breakpoint
CREATE TYPE "public"."riasec_attempt_status" AS ENUM('in_progress', 'submitted');--> statement-breakpoint
CREATE TYPE "public"."riasec_dimension" AS ENUM('R', 'I', 'A', 'S', 'E', 'C');--> statement-breakpoint
CREATE TYPE "public"."roadmap_item_status" AS ENUM('todo', 'learning', 'done');--> statement-breakpoint
CREATE TYPE "public"."roadmap_plan_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."skill_progress_status" AS ENUM('todo', 'learning', 'done');--> statement-breakpoint
CREATE TYPE "public"."transcript_source" AS ENUM('voice', 'text');--> statement-breakpoint
CREATE TYPE "public"."user_category" AS ENUM('fresh_graduate', 'job_seeker', 'beginner_no_experience', 'other');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" text DEFAULT 'user' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_activity_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"activity_date" date NOT NULL,
	"activity_count" integer DEFAULT 0 NOT NULL,
	"first_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_activity_days_user_date_uq" UNIQUE("user_id","activity_date")
);
--> statement-breakpoint
CREATE TABLE "user_consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"consent_type" "consent_type" NOT NULL,
	"granted" boolean NOT NULL,
	"policy_version" text NOT NULL,
	"source" text DEFAULT 'user' NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"user_category" "user_category",
	"experience_level" "experience_level",
	"education_context" text,
	"field_of_interest" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"target_role" text,
	"career_goals" text,
	"preferred_locale" text DEFAULT 'id-ID' NOT NULL,
	"location" text,
	"onboarding_step" text,
	"onboarding_completed_at" timestamp with time zone,
	"preparation_completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"locale" text DEFAULT 'id-ID' NOT NULL,
	"subtitle_enabled" boolean DEFAULT true NOT NULL,
	"voice_rate" integer DEFAULT 100 NOT NULL,
	"voice_volume" integer DEFAULT 100 NOT NULL,
	"input_method" text DEFAULT 'text' NOT NULL,
	"font_size" text DEFAULT 'medium' NOT NULL,
	"contrast_mode" text DEFAULT 'normal' NOT NULL,
	"reduced_motion" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_settings_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "riasec_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"instrument_version" text NOT NULL,
	"attempt_number" integer NOT NULL,
	"status" "riasec_attempt_status" DEFAULT 'in_progress' NOT NULL,
	"answers_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"scores_json" jsonb,
	"top_code" text,
	"tie_indicators_json" jsonb,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "riasec_instruments" (
	"version" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" "content_approval_status" DEFAULT 'pending_approval' NOT NULL,
	"scale_min" integer DEFAULT 1 NOT NULL,
	"scale_max" integer DEFAULT 5 NOT NULL,
	"expected_item_count" integer DEFAULT 18 NOT NULL,
	"items_per_dimension" integer DEFAULT 3 NOT NULL,
	"source" text,
	"license_note" text,
	"disclaimer" text,
	"created_by" text,
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "riasec_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"instrument_version" text NOT NULL,
	"item_order" integer NOT NULL,
	"dimension" "riasec_dimension" NOT NULL,
	"text" text NOT NULL,
	"reverse_scored" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_catalog" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"field" text NOT NULL,
	"description" text NOT NULL,
	"tasks_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"education_paths_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"riasec_tags_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"field_tags_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"experience_levels_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"locale" text DEFAULT 'id-ID' NOT NULL,
	"source" text NOT NULL,
	"source_url" text,
	"source_version" text NOT NULL,
	"license_note" text,
	"is_official" boolean DEFAULT false NOT NULL,
	"provenance_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"salary_note" text NOT NULL,
	"fetched_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"lifecycle_status" "lifecycle_status" DEFAULT 'published' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "career_catalog_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "career_recommendation_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"status" "recommendation_run_status" DEFAULT 'completed' NOT NULL,
	"algorithm_version" text NOT NULL,
	"input_snapshot_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_recommendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"career_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"relevance_score" real NOT NULL,
	"reason_codes_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"factors_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"unknowns_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"hidden_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "career_skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"career_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"is_core" boolean DEFAULT true NOT NULL,
	"importance_level" integer,
	"expected_level" integer,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"source" text NOT NULL,
	"source_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "career_skills_career_skill_uq" UNIQUE("career_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"category" text,
	"description" text,
	"locale" text DEFAULT 'id-ID' NOT NULL,
	"source" text NOT NULL,
	"source_url" text,
	"source_version" text NOT NULL,
	"license_note" text,
	"provenance_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "skills_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "user_career_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"interests_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"preferred_fields_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"weights_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"locale" text,
	"location" text,
	"exclude_career_slugs_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"hidden_career_slugs_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_career_preferences_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "user_target_careers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"career_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_target_careers_user_career_uq" UNIQUE("user_id","career_id")
);
--> statement-breakpoint
CREATE TABLE "learning_resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"provider" text NOT NULL,
	"url" text NOT NULL,
	"format" "resource_format" NOT NULL,
	"level" "resource_level" NOT NULL,
	"locale" text DEFAULT 'id-ID' NOT NULL,
	"duration_minutes" integer,
	"description" text,
	"license_note" text NOT NULL,
	"terms_url" text,
	"is_free" boolean,
	"skill_id" uuid,
	"career_id" uuid,
	"last_checked_at" timestamp with time zone NOT NULL,
	"lifecycle_status" "lifecycle_status" DEFAULT 'published' NOT NULL,
	"source" text NOT NULL,
	"source_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roadmap_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"skill_id" uuid,
	"resource_id" uuid,
	"title" text NOT NULL,
	"description" text,
	"item_type" text DEFAULT 'learning' NOT NULL,
	"status" "roadmap_item_status" DEFAULT 'todo' NOT NULL,
	"order_index" integer NOT NULL,
	"prerequisite_skill_id" uuid,
	"rationale" text,
	"time_estimate_minutes" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roadmap_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"career_id" uuid NOT NULL,
	"title" text NOT NULL,
	"status" "roadmap_plan_status" DEFAULT 'active' NOT NULL,
	"snapshot_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_skill_evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"skill_id" uuid NOT NULL,
	"evidence_type" "evidence_type" NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"occurred_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_skill_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"skill_id" uuid NOT NULL,
	"status" "skill_progress_status" DEFAULT 'todo' NOT NULL,
	"self_rating" integer,
	"is_self_reported" boolean DEFAULT false NOT NULL,
	"evidence_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_skill_progress_user_skill_uq" UNIQUE("user_id","skill_id"),
	CONSTRAINT "user_skill_progress_self_rating_check" CHECK (self_rating is null or (self_rating >= 1 and self_rating <= 5))
);
--> statement-breakpoint
CREATE TABLE "user_learning_bookmarks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"resource_id" uuid NOT NULL,
	"is_bookmarked" boolean DEFAULT true NOT NULL,
	"is_completed" boolean DEFAULT false NOT NULL,
	"progress_percent" integer DEFAULT 0 NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_learning_bookmarks_user_resource_uq" UNIQUE("user_id","resource_id"),
	CONSTRAINT "user_learning_bookmarks_progress_check" CHECK (progress_percent >= 0 and progress_percent <= 100)
);
--> statement-breakpoint
CREATE TABLE "interview_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"career_id" uuid,
	"career_slug" text NOT NULL,
	"target_role" text NOT NULL,
	"experience_level" "experience_level" NOT NULL,
	"locale" text DEFAULT 'id-ID' NOT NULL,
	"modality" "interview_modality" NOT NULL,
	"total_questions" integer NOT NULL,
	"rubric_version" text NOT NULL,
	"model_manifest_version" text,
	"personalization_snapshot_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" "interview_session_status" DEFAULT 'created' NOT NULL,
	"idempotency_key" text,
	"started_at" timestamp with time zone,
	"paused_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "interview_sessions_total_questions_check" CHECK (total_questions in (3, 5))
);
--> statement-breakpoint
CREATE TABLE "interview_turn_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"turn_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"attempt_number" integer NOT NULL,
	"status" "attempt_status" DEFAULT 'draft' NOT NULL,
	"transcript_text" text NOT NULL,
	"transcript_original_text" text NOT NULL,
	"transcript_version" integer DEFAULT 1 NOT NULL,
	"transcript_hash" text NOT NULL,
	"transcript_source" "transcript_source" NOT NULL,
	"transcript_edited" boolean DEFAULT false NOT NULL,
	"stt_confidence" real,
	"idempotency_key" text,
	"last_error_code" text,
	"submitted_at" timestamp with time zone,
	"evaluated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "interview_turns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"turn_order" integer NOT NULL,
	"question_id" uuid NOT NULL,
	"question_version" text NOT NULL,
	"question_text" text NOT NULL,
	"probes_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"competency_tags_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"question_type" "question_type" NOT NULL,
	"level" "question_level" NOT NULL,
	"status" "interview_turn_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "question_bank" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_code" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"career_id" uuid,
	"career_slug" text,
	"skill_id" uuid,
	"question_text" text NOT NULL,
	"probes_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"competency_tags_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"level" "question_level" DEFAULT 'entry' NOT NULL,
	"question_type" "question_type" NOT NULL,
	"locale" text DEFAULT 'id-ID' NOT NULL,
	"owner" text NOT NULL,
	"reviewer" text,
	"reviewed_at" timestamp with time zone,
	"rubric_version" text NOT NULL,
	"source" text NOT NULL,
	"lifecycle_status" "lifecycle_status" DEFAULT 'draft' NOT NULL,
	"supersedes_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "turn_evaluations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"turn_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"evaluation_number" integer DEFAULT 1 NOT NULL,
	"status" "evaluation_status" NOT NULL,
	"overall_score" real,
	"dimension_results_json" jsonb NOT NULL,
	"evidence_quotes_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"rejected_evidence_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"missing_aspects_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"improvement_tips_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"improved_example" text,
	"feedback_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"sufficiency_reasons_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"extraction_json" jsonb,
	"evaluator_source" text NOT NULL,
	"extraction_status" text,
	"rubric_version" text NOT NULL,
	"model_manifest_version" text,
	"prompt_version" text,
	"transcript_version" integer NOT NULL,
	"transcript_hash" text NOT NULL,
	"ai_request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "turn_evaluations_overall_score_check" CHECK (overall_score is null or (overall_score >= 0 and overall_score <= 100))
);
--> statement-breakpoint
CREATE TABLE "personalization_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"riasec_attempt_id" uuid,
	"algorithm_version" text NOT NULL,
	"context_json" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "preparation_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"status" "preparation_run_status" DEFAULT 'pending' NOT NULL,
	"context_fingerprint" text NOT NULL,
	"context_snapshot_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"personalization_snapshot_id" uuid,
	"idempotency_key" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "preparation_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"step_key" text NOT NULL,
	"step_order" integer NOT NULL,
	"status" "preparation_step_status" DEFAULT 'pending' NOT NULL,
	"progress_metadata_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"error_code" text,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" text,
	"actor_role" text,
	"action" text NOT NULL,
	"entity_type" text,
	"entity_id" text,
	"metadata_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"version" text,
	"action" text NOT NULL,
	"status_from" text,
	"status_to" text,
	"editor_user_id" text,
	"reviewer_user_id" text,
	"source" text,
	"reason" text,
	"changed_fields_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "idempotency_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"scope" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"request_hash" text NOT NULL,
	"resource_type" text,
	"resource_id" text,
	"response_status" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "model_manifests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"manifest_version" text NOT NULL,
	"artifact_type" "manifest_type" DEFAULT 'evidence_extraction' NOT NULL,
	"name" text NOT NULL,
	"version" text NOT NULL,
	"sha256" text,
	"actual_size_bytes" bigint,
	"runtime" text,
	"quantization" text,
	"locale" text,
	"license" text NOT NULL,
	"source_url" text,
	"prompt_version" text,
	"preprocessing_version" text,
	"approval_status" "content_approval_status" DEFAULT 'pending_approval' NOT NULL,
	"metadata_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rubric_versions" (
	"version" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"weights_json" jsonb NOT NULL,
	"descriptors_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"scoring_rules_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" "content_approval_status" DEFAULT 'pending_approval' NOT NULL,
	"scoring_enabled" boolean DEFAULT false NOT NULL,
	"source" text,
	"created_by" text,
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_activity_days" ADD CONSTRAINT "user_activity_days_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_consents" ADD CONSTRAINT "user_consents_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "riasec_attempts" ADD CONSTRAINT "riasec_attempts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "riasec_attempts" ADD CONSTRAINT "riasec_attempts_instrument_version_riasec_instruments_version_fk" FOREIGN KEY ("instrument_version") REFERENCES "public"."riasec_instruments"("version") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "riasec_items" ADD CONSTRAINT "riasec_items_instrument_version_riasec_instruments_version_fk" FOREIGN KEY ("instrument_version") REFERENCES "public"."riasec_instruments"("version") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_recommendation_runs" ADD CONSTRAINT "career_recommendation_runs_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_recommendations" ADD CONSTRAINT "career_recommendations_run_id_career_recommendation_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."career_recommendation_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_recommendations" ADD CONSTRAINT "career_recommendations_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_recommendations" ADD CONSTRAINT "career_recommendations_career_id_career_catalog_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."career_catalog"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_skills" ADD CONSTRAINT "career_skills_career_id_career_catalog_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."career_catalog"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_skills" ADD CONSTRAINT "career_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_career_preferences" ADD CONSTRAINT "user_career_preferences_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_target_careers" ADD CONSTRAINT "user_target_careers_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_target_careers" ADD CONSTRAINT "user_target_careers_career_id_career_catalog_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."career_catalog"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_resources" ADD CONSTRAINT "learning_resources_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_resources" ADD CONSTRAINT "learning_resources_career_id_career_catalog_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."career_catalog"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_items" ADD CONSTRAINT "roadmap_items_plan_id_roadmap_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."roadmap_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_items" ADD CONSTRAINT "roadmap_items_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_items" ADD CONSTRAINT "roadmap_items_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_items" ADD CONSTRAINT "roadmap_items_resource_id_learning_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_items" ADD CONSTRAINT "roadmap_items_prerequisite_skill_id_skills_id_fk" FOREIGN KEY ("prerequisite_skill_id") REFERENCES "public"."skills"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_plans" ADD CONSTRAINT "roadmap_plans_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_plans" ADD CONSTRAINT "roadmap_plans_career_id_career_catalog_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."career_catalog"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_skill_evidence" ADD CONSTRAINT "user_skill_evidence_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_skill_evidence" ADD CONSTRAINT "user_skill_evidence_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_skill_progress" ADD CONSTRAINT "user_skill_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_skill_progress" ADD CONSTRAINT "user_skill_progress_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_learning_bookmarks" ADD CONSTRAINT "user_learning_bookmarks_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_learning_bookmarks" ADD CONSTRAINT "user_learning_bookmarks_resource_id_learning_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."learning_resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_career_id_career_catalog_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."career_catalog"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_turn_attempts" ADD CONSTRAINT "interview_turn_attempts_turn_id_interview_turns_id_fk" FOREIGN KEY ("turn_id") REFERENCES "public"."interview_turns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_turn_attempts" ADD CONSTRAINT "interview_turn_attempts_session_id_interview_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."interview_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_turn_attempts" ADD CONSTRAINT "interview_turn_attempts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_turns" ADD CONSTRAINT "interview_turns_session_id_interview_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."interview_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interview_turns" ADD CONSTRAINT "interview_turns_question_id_question_bank_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question_bank"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_bank" ADD CONSTRAINT "question_bank_career_id_career_catalog_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."career_catalog"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_bank" ADD CONSTRAINT "question_bank_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turn_evaluations" ADD CONSTRAINT "turn_evaluations_attempt_id_interview_turn_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."interview_turn_attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turn_evaluations" ADD CONSTRAINT "turn_evaluations_turn_id_interview_turns_id_fk" FOREIGN KEY ("turn_id") REFERENCES "public"."interview_turns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turn_evaluations" ADD CONSTRAINT "turn_evaluations_session_id_interview_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."interview_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "turn_evaluations" ADD CONSTRAINT "turn_evaluations_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personalization_snapshots" ADD CONSTRAINT "personalization_snapshots_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personalization_snapshots" ADD CONSTRAINT "personalization_snapshots_riasec_attempt_id_riasec_attempts_id_fk" FOREIGN KEY ("riasec_attempt_id") REFERENCES "public"."riasec_attempts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preparation_runs" ADD CONSTRAINT "preparation_runs_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preparation_runs" ADD CONSTRAINT "preparation_runs_personalization_snapshot_id_personalization_snapshots_id_fk" FOREIGN KEY ("personalization_snapshot_id") REFERENCES "public"."personalization_snapshots"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preparation_steps" ADD CONSTRAINT "preparation_steps_run_id_preparation_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."preparation_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preparation_steps" ADD CONSTRAINT "preparation_steps_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_editor_user_id_user_id_fk" FOREIGN KEY ("editor_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_reviewer_user_id_user_id_fk" FOREIGN KEY ("reviewer_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "idempotency_records" ADD CONSTRAINT "idempotency_records_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "user_activity_days_user_date_idx" ON "user_activity_days" USING btree ("user_id","activity_date");--> statement-breakpoint
CREATE UNIQUE INDEX "user_consents_one_active_per_type_uq" ON "user_consents" USING btree ("user_id","consent_type") WHERE revoked_at is null;--> statement-breakpoint
CREATE INDEX "user_consents_user_type_idx" ON "user_consents" USING btree ("user_id","consent_type");--> statement-breakpoint
CREATE UNIQUE INDEX "riasec_attempts_user_version_number_uq" ON "riasec_attempts" USING btree ("user_id","instrument_version","attempt_number");--> statement-breakpoint
CREATE UNIQUE INDEX "riasec_attempts_one_active_draft_uq" ON "riasec_attempts" USING btree ("user_id","instrument_version") WHERE status = 'in_progress';--> statement-breakpoint
CREATE INDEX "riasec_attempts_user_idx" ON "riasec_attempts" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "riasec_items_version_order_uq" ON "riasec_items" USING btree ("instrument_version","item_order");--> statement-breakpoint
CREATE INDEX "riasec_items_version_idx" ON "riasec_items" USING btree ("instrument_version");--> statement-breakpoint
CREATE INDEX "career_catalog_locale_status_idx" ON "career_catalog" USING btree ("locale","lifecycle_status");--> statement-breakpoint
CREATE INDEX "career_catalog_title_idx" ON "career_catalog" USING btree ("title");--> statement-breakpoint
CREATE INDEX "career_recommendation_runs_user_idx" ON "career_recommendation_runs" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "career_recommendations_run_career_uq" ON "career_recommendations" USING btree ("run_id","career_id");--> statement-breakpoint
CREATE INDEX "career_recommendations_user_idx" ON "career_recommendations" USING btree ("user_id","run_id");--> statement-breakpoint
CREATE INDEX "career_skills_career_idx" ON "career_skills" USING btree ("career_id");--> statement-breakpoint
CREATE INDEX "user_target_careers_user_idx" ON "user_target_careers" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "learning_resources_skill_idx" ON "learning_resources" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "learning_resources_locale_status_idx" ON "learning_resources" USING btree ("locale","lifecycle_status");--> statement-breakpoint
CREATE INDEX "learning_resources_level_idx" ON "learning_resources" USING btree ("level");--> statement-breakpoint
CREATE INDEX "roadmap_items_plan_order_idx" ON "roadmap_items" USING btree ("plan_id","order_index");--> statement-breakpoint
CREATE INDEX "roadmap_items_user_idx" ON "roadmap_items" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "roadmap_plans_one_active_per_career_uq" ON "roadmap_plans" USING btree ("user_id","career_id") WHERE status = 'active';--> statement-breakpoint
CREATE INDEX "roadmap_plans_user_idx" ON "roadmap_plans" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_skill_evidence_user_skill_idx" ON "user_skill_evidence" USING btree ("user_id","skill_id");--> statement-breakpoint
CREATE INDEX "user_skill_progress_user_idx" ON "user_skill_progress" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_learning_bookmarks_user_idx" ON "user_learning_bookmarks" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "interview_sessions_user_idempotency_uq" ON "interview_sessions" USING btree ("user_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "interview_sessions_user_idx" ON "interview_sessions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "interview_turn_attempts_turn_number_uq" ON "interview_turn_attempts" USING btree ("turn_id","attempt_number");--> statement-breakpoint
CREATE UNIQUE INDEX "interview_turn_attempts_user_idempotency_uq" ON "interview_turn_attempts" USING btree ("user_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "interview_turn_attempts_turn_idx" ON "interview_turn_attempts" USING btree ("turn_id","attempt_number");--> statement-breakpoint
CREATE INDEX "interview_turn_attempts_user_idx" ON "interview_turn_attempts" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "interview_turns_session_order_uq" ON "interview_turns" USING btree ("session_id","turn_order");--> statement-breakpoint
CREATE INDEX "interview_turns_session_idx" ON "interview_turns" USING btree ("session_id","turn_order");--> statement-breakpoint
CREATE UNIQUE INDEX "question_bank_code_version_locale_uq" ON "question_bank" USING btree ("question_code","version","locale");--> statement-breakpoint
CREATE INDEX "question_bank_locale_status_idx" ON "question_bank" USING btree ("locale","lifecycle_status");--> statement-breakpoint
CREATE INDEX "question_bank_career_idx" ON "question_bank" USING btree ("career_slug","lifecycle_status");--> statement-breakpoint
CREATE UNIQUE INDEX "turn_evaluations_attempt_number_uq" ON "turn_evaluations" USING btree ("attempt_id","evaluation_number");--> statement-breakpoint
CREATE INDEX "turn_evaluations_attempt_idx" ON "turn_evaluations" USING btree ("attempt_id","created_at");--> statement-breakpoint
CREATE INDEX "turn_evaluations_session_idx" ON "turn_evaluations" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "turn_evaluations_user_idx" ON "turn_evaluations" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "personalization_snapshots_user_idx" ON "personalization_snapshots" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "preparation_runs_user_idempotency_uq" ON "preparation_runs" USING btree ("user_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "preparation_runs_user_idx" ON "preparation_runs" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "preparation_steps_run_key_uq" ON "preparation_steps" USING btree ("run_id","step_key");--> statement-breakpoint
CREATE INDEX "preparation_steps_run_idx" ON "preparation_steps" USING btree ("run_id","step_order");--> statement-breakpoint
CREATE INDEX "preparation_steps_user_idx" ON "preparation_steps" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_idx" ON "audit_logs" USING btree ("actor_user_id");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_logs_created_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "content_revisions_entity_idx" ON "content_revisions" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "content_revisions_created_idx" ON "content_revisions" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "idempotency_records_user_scope_key_uq" ON "idempotency_records" USING btree ("user_id","scope","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "model_manifests_version_uq" ON "model_manifests" USING btree ("manifest_version");--> statement-breakpoint
CREATE INDEX "model_manifests_type_status_idx" ON "model_manifests" USING btree ("artifact_type","approval_status");