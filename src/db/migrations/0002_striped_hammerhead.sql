CREATE TABLE "learning_activity_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"activity_key" text NOT NULL,
	"activity_type" text NOT NULL,
	"attempt_number" integer NOT NULL,
	"response" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_correct" boolean,
	"score" integer,
	"max_score" integer,
	"idempotency_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_activity_attempts_score_check" CHECK (score is null or (score >= 0 and score <= 100)),
	CONSTRAINT "learning_activity_attempts_attempt_number_check" CHECK (attempt_number >= 1)
);
--> statement-breakpoint
CREATE TABLE "learning_lesson_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"lesson_key" text NOT NULL,
	"world_key" text NOT NULL,
	"content_version" text NOT NULL,
	"lesson_version" integer NOT NULL,
	"run_number" integer NOT NULL,
	"status" text DEFAULT 'in_progress' NOT NULL,
	"last_activity_key" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_lesson_runs_user_lesson_run_uq" UNIQUE("user_id","lesson_key","run_number"),
	CONSTRAINT "learning_lesson_runs_status_check" CHECK (status in ('in_progress', 'completed')),
	CONSTRAINT "learning_lesson_runs_run_number_check" CHECK (run_number >= 1)
);
--> statement-breakpoint
ALTER TABLE "learning_activity_attempts" ADD CONSTRAINT "learning_activity_attempts_run_id_learning_lesson_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."learning_lesson_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_activity_attempts" ADD CONSTRAINT "learning_activity_attempts_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_lesson_runs" ADD CONSTRAINT "learning_lesson_runs_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_activity_attempts_run_activity_number_uq" ON "learning_activity_attempts" USING btree ("run_id","activity_key","attempt_number");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_activity_attempts_run_activity_idempotency_uq" ON "learning_activity_attempts" USING btree ("run_id","activity_key","idempotency_key");--> statement-breakpoint
CREATE INDEX "learning_activity_attempts_user_created_idx" ON "learning_activity_attempts" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "learning_activity_attempts_run_activity_idx" ON "learning_activity_attempts" USING btree ("run_id","activity_key");--> statement-breakpoint
CREATE INDEX "learning_lesson_runs_user_status_idx" ON "learning_lesson_runs" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "learning_lesson_runs_user_lesson_idx" ON "learning_lesson_runs" USING btree ("user_id","lesson_key");--> statement-breakpoint
CREATE INDEX "learning_lesson_runs_user_updated_idx" ON "learning_lesson_runs" USING btree ("user_id","updated_at");