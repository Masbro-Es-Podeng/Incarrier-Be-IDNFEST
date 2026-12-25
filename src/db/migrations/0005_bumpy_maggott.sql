CREATE TABLE "coaching_artifacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"session_id" uuid NOT NULL,
	"report_id" uuid,
	"turn_id" uuid,
	"attempt_id" uuid,
	"artifact_type" text NOT NULL,
	"variant_key" text DEFAULT 'default' NOT NULL,
	"cache_key" text NOT NULL,
	"locale" text DEFAULT 'id-ID' NOT NULL,
	"status" text DEFAULT 'completed' NOT NULL,
	"source" text,
	"payload_json" jsonb,
	"model_name" text,
	"prompt_version" text,
	"rubric_version" text,
	"extractor_version" text,
	"ai_request_id" text,
	"error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "coaching_artifacts" ADD CONSTRAINT "coaching_artifacts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coaching_artifacts" ADD CONSTRAINT "coaching_artifacts_session_id_interview_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."interview_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coaching_artifacts" ADD CONSTRAINT "coaching_artifacts_report_id_interview_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."interview_reports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coaching_artifacts" ADD CONSTRAINT "coaching_artifacts_turn_id_interview_turns_id_fk" FOREIGN KEY ("turn_id") REFERENCES "public"."interview_turns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coaching_artifacts" ADD CONSTRAINT "coaching_artifacts_attempt_id_interview_turn_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."interview_turn_attempts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "coaching_artifacts_user_cache_key_uq" ON "coaching_artifacts" USING btree ("user_id","cache_key");--> statement-breakpoint
CREATE INDEX "coaching_artifacts_session_idx" ON "coaching_artifacts" USING btree ("user_id","session_id","artifact_type");