-- v1.0 baseline (INFR-MIG-01): one-time destructive reset of the pre-alpha POC
-- schema (demo data only). IF EXISTS makes this a no-op on fresh databases.
DROP TABLE IF EXISTS "score_feedback" CASCADE;
DROP TABLE IF EXISTS "scores" CASCADE;
DROP TABLE IF EXISTS "transcript_turns" CASCADE;
DROP TABLE IF EXISTS "attempts" CASCADE;
DROP TABLE IF EXISTS "stations" CASCADE;
DROP TABLE IF EXISTS "rubrics" CASCADE;
DROP TABLE IF EXISTS "cases" CASCADE;
DROP TABLE IF EXISTS "users" CASCADE;
DROP TYPE IF EXISTS "university" CASCADE;
DROP TYPE IF EXISTS "clinical_system" CASCADE;
DROP TYPE IF EXISTS "difficulty" CASCADE;
DROP TYPE IF EXISTS "station_type" CASCADE;
DROP TYPE IF EXISTS "case_status" CASCADE;
DROP TYPE IF EXISTS "global_rating" CASCADE;
DROP TYPE IF EXISTS "plan_tier" CASCADE;
DROP TYPE IF EXISTS "user_role" CASCADE;
DROP TYPE IF EXISTS "attempt_status" CASCADE;
DROP TYPE IF EXISTS "turn_role" CASCADE;
DROP TYPE IF EXISTS "case_provenance" CASCADE;
DROP TYPE IF EXISTS "feedback_rating" CASCADE;
CREATE TYPE "public"."attempt_status" AS ENUM('active', 'scored', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."feedback_rating" AS ENUM('fair', 'unfair');--> statement-breakpoint
CREATE TYPE "public"."case_provenance" AS ENUM('authentic-uwa', 'ai-generated');--> statement-breakpoint
CREATE TYPE "public"."turn_role" AS ENUM('student', 'patient', 'system');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('student', 'admin');--> statement-breakpoint
CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"case_id" text NOT NULL,
	"status" "attempt_status" DEFAULT 'active' NOT NULL,
	"current_phase" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cases" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"specialty" text NOT NULL,
	"difficulty" text NOT NULL,
	"time_limit_min" integer NOT NULL,
	"setting" text NOT NULL,
	"interaction" text NOT NULL,
	"station_phases" text[] NOT NULL,
	"candidate_instructions" text NOT NULL,
	"patient_script" jsonb NOT NULL,
	"examiner_script" jsonb NOT NULL,
	"progression_cards" jsonb,
	"rubric" jsonb NOT NULL,
	"model_answer" jsonb,
	"disclaimer" text NOT NULL,
	"provenance" "case_provenance" DEFAULT 'authentic-uwa' NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "score_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"score_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"rating" "feedback_rating" NOT NULL,
	"comment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"raw_examiner_response" jsonb NOT NULL,
	"sections" jsonb NOT NULL,
	"empathy" jsonb NOT NULL,
	"global" jsonb NOT NULL,
	"top_coaching" jsonb NOT NULL,
	"weighted_total_num" numeric(6, 4),
	"model" text NOT NULL,
	"usage" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scores_attempt_id_unique" UNIQUE("attempt_id")
);
--> statement-breakpoint
CREATE TABLE "transcript_turns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"phase" text NOT NULL,
	"turn_no" integer NOT NULL,
	"role" "turn_role" NOT NULL,
	"content" text NOT NULL,
	"usage" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clerk_id" text NOT NULL,
	"email" text NOT NULL,
	"display_name" text,
	"role" "user_role" DEFAULT 'student' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerk_id_unique" UNIQUE("clerk_id")
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_feedback" ADD CONSTRAINT "score_feedback_score_id_scores_id_fk" FOREIGN KEY ("score_id") REFERENCES "public"."scores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_feedback" ADD CONSTRAINT "score_feedback_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_attempt_id_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transcript_turns" ADD CONSTRAINT "transcript_turns_attempt_id_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempts_user_idx" ON "attempts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "attempts_case_idx" ON "attempts" USING btree ("case_id");--> statement-breakpoint
CREATE UNIQUE INDEX "score_feedback_score_user_idx" ON "score_feedback" USING btree ("score_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "transcript_turns_attempt_turn_idx" ON "transcript_turns" USING btree ("attempt_id","turn_no");--> statement-breakpoint
CREATE INDEX "transcript_turns_attempt_idx" ON "transcript_turns" USING btree ("attempt_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_clerk_id_idx" ON "users" USING btree ("clerk_id");