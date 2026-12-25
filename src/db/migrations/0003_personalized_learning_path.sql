CREATE TABLE "learning_path_module_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"path_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"module_id" text NOT NULL,
	"attempt_number" integer NOT NULL,
	"submissions_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"result_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"earned_points" real NOT NULL,
	"max_points" integer NOT NULL,
	"score_percentage" real NOT NULL,
	"passed" boolean NOT NULL,
	"idempotency_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_path_module_attempts_score_check" CHECK (score_percentage >= 0 and score_percentage <= 100),
	CONSTRAINT "learning_path_module_attempts_attempt_number_check" CHECK (attempt_number >= 1)
);
--> statement-breakpoint
CREATE TABLE "learning_paths" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"target_id" uuid NOT NULL,
	"source_session_id" uuid,
	"source_report_id" uuid,
	"ai_path_id" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"target_role" text NOT NULL,
	"experience_level" text NOT NULL,
	"locale" text DEFAULT 'id-ID' NOT NULL,
	"summary" text NOT NULL,
	"focus_dimensions_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"estimated_total_minutes" integer NOT NULL,
	"modules_snapshot_json" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"answer_key_token" text,
	"evidence_summary_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"source" text DEFAULT 'ai_service' NOT NULL,
	"model_manifest_version" text,
	"rubric_version" text,
	"prompt_version" text,
	"idempotency_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_paths_status_check" CHECK (status in ('active', 'superseded')),
	CONSTRAINT "learning_paths_estimated_minutes_check" CHECK (estimated_total_minutes >= 0)
);
--> statement-breakpoint
ALTER TABLE "learning_path_module_attempts" ADD CONSTRAINT "learning_path_module_attempts_path_id_learning_paths_id_fk" FOREIGN KEY ("path_id") REFERENCES "public"."learning_paths"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_path_module_attempts" ADD CONSTRAINT "learning_path_module_attempts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_paths" ADD CONSTRAINT "learning_paths_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_paths" ADD CONSTRAINT "learning_paths_target_id_interview_targets_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."interview_targets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_paths" ADD CONSTRAINT "learning_paths_source_session_id_interview_sessions_id_fk" FOREIGN KEY ("source_session_id") REFERENCES "public"."interview_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_paths" ADD CONSTRAINT "learning_paths_source_report_id_interview_reports_id_fk" FOREIGN KEY ("source_report_id") REFERENCES "public"."interview_reports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_path_module_attempts_path_module_num_uq" ON "learning_path_module_attempts" USING btree ("path_id","module_id","attempt_number");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_path_module_attempts_user_idempotency_uq" ON "learning_path_module_attempts" USING btree ("user_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "learning_path_module_attempts_path_module_idx" ON "learning_path_module_attempts" USING btree ("path_id","module_id");--> statement-breakpoint
CREATE INDEX "learning_path_module_attempts_user_created_idx" ON "learning_path_module_attempts" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_paths_user_idempotency_uq" ON "learning_paths" USING btree ("user_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_paths_one_active_per_user_target_uq" ON "learning_paths" USING btree ("user_id","target_id") WHERE status = 'active';--> statement-breakpoint
CREATE INDEX "learning_paths_user_target_status_idx" ON "learning_paths" USING btree ("user_id","target_id","status","created_at");--> statement-breakpoint
CREATE INDEX "learning_paths_user_created_idx" ON "learning_paths" USING btree ("user_id","created_at");