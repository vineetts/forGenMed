ALTER TABLE "scores" ADD COLUMN "gates" jsonb;--> statement-breakpoint
ALTER TABLE "scores" ADD COLUMN "must_pass_failed" boolean;