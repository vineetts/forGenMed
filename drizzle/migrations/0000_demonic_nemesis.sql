CREATE TYPE "public"."case_status" AS ENUM('draft', 'published', 'retired');--> statement-breakpoint
CREATE TYPE "public"."difficulty" AS ENUM('junior', 'intermediate', 'senior');--> statement-breakpoint
CREATE TYPE "public"."global_rating" AS ENUM('clear_fail', 'borderline', 'pass', 'good', 'excellent');--> statement-breakpoint
CREATE TYPE "public"."plan_tier" AS ENUM('free', 'premium', 'byo_key');--> statement-breakpoint
CREATE TYPE "public"."station_type" AS ENUM('history_taking');--> statement-breakpoint
CREATE TYPE "public"."clinical_system" AS ENUM('cardio', 'resp', 'gi', 'neuro', 'msk', 'endo', 'renal', 'psych', 'paeds', 'obgyn', 'derm', 'ent', 'haem', 'infect', 'general');--> statement-breakpoint
CREATE TYPE "public"."university" AS ENUM('usyd', 'unimelb', 'monash', 'unsw', 'uq', 'uwa', 'adelaide', 'deakin', 'flinders', 'griffith', 'uon', 'uts', 'wsu', 'other');--> statement-breakpoint
CREATE TABLE "attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"station_id" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"completed" boolean DEFAULT false NOT NULL,
	"time_used_seconds" integer,
	"transcript" jsonb DEFAULT '[]'::jsonb,
	"patient_model" text,
	"patient_system_prompt_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"system" "clinical_system" NOT NULL,
	"difficulty" "difficulty" NOT NULL,
	"summary" text,
	"patient_profile" jsonb NOT NULL,
	"clinical_facts" jsonb NOT NULL,
	"red_flags" jsonb DEFAULT '[]'::jsonb,
	"differentials" jsonb DEFAULT '[]'::jsonb,
	"hidden_agenda" text,
	"australian_context" jsonb,
	"source_yaml_hash" text,
	"status" "case_status" DEFAULT 'draft' NOT NULL,
	"author_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cases_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "rubrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"station_type" "station_type" NOT NULL,
	"schema" jsonb NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "score_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"score_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"rating" text NOT NULL,
	"comment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"rubric_id" uuid NOT NULL,
	"rubric_version" integer NOT NULL,
	"overall_percent" integer NOT NULL,
	"global_rating" "global_rating" NOT NULL,
	"section_scores" jsonb NOT NULL,
	"communication" jsonb,
	"differentials_considered" jsonb DEFAULT '[]'::jsonb,
	"coaching_tips" jsonb DEFAULT '[]'::jsonb,
	"examiner_model" text NOT NULL,
	"examiner_raw_response" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scores_attempt_id_unique" UNIQUE("attempt_id")
);
--> statement-breakpoint
CREATE TABLE "stations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"station_type" "station_type" NOT NULL,
	"door_note" text NOT NULL,
	"time_limit_seconds" integer DEFAULT 480 NOT NULL,
	"rubric_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clerk_id" text NOT NULL,
	"email" text NOT NULL,
	"display_name" text,
	"university" "university",
	"year_of_study" integer,
	"plan_tier" "plan_tier" DEFAULT 'free' NOT NULL,
	"model_config" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerk_id_unique" UNIQUE("clerk_id")
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_station_id_stations_id_fk" FOREIGN KEY ("station_id") REFERENCES "public"."stations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cases" ADD CONSTRAINT "cases_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_feedback" ADD CONSTRAINT "score_feedback_score_id_scores_id_fk" FOREIGN KEY ("score_id") REFERENCES "public"."scores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_feedback" ADD CONSTRAINT "score_feedback_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_attempt_id_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_rubric_id_rubrics_id_fk" FOREIGN KEY ("rubric_id") REFERENCES "public"."rubrics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stations" ADD CONSTRAINT "stations_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stations" ADD CONSTRAINT "stations_rubric_id_rubrics_id_fk" FOREIGN KEY ("rubric_id") REFERENCES "public"."rubrics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attempts_user_idx" ON "attempts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "attempts_station_idx" ON "attempts" USING btree ("station_id");--> statement-breakpoint
CREATE INDEX "cases_system_idx" ON "cases" USING btree ("system");--> statement-breakpoint
CREATE INDEX "cases_status_idx" ON "cases" USING btree ("status");--> statement-breakpoint
CREATE INDEX "rubrics_type_default_idx" ON "rubrics" USING btree ("station_type","is_default");--> statement-breakpoint
CREATE INDEX "stations_case_idx" ON "stations" USING btree ("case_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_clerk_id_idx" ON "users" USING btree ("clerk_id");