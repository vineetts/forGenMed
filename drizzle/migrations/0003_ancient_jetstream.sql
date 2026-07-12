ALTER TABLE "cases" ALTER COLUMN "patient_script" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "cases" DROP COLUMN "provenance";--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "provenance" jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "scores" ALTER COLUMN "empathy" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "body_system" text;--> statement-breakpoint
ALTER TABLE "cases" ADD COLUMN "year" text;--> statement-breakpoint
ALTER TABLE "scores" ADD COLUMN "op_ps" jsonb;--> statement-breakpoint
DROP TYPE "public"."case_provenance";