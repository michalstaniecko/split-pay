CREATE TYPE "public"."receipt_reading_outcome" AS ENUM('read', 'unreadable', 'failed');--> statement-breakpoint
ALTER TABLE "receipt_readings" DROP CONSTRAINT "receipt_readings_requested_by_user_id_fk";
--> statement-breakpoint
ALTER TABLE "receipt_readings" ALTER COLUMN "requested_by" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "receipt_readings" ADD COLUMN "outcome" "receipt_reading_outcome";--> statement-breakpoint
ALTER TABLE "receipt_readings" ADD COLUMN "model" text;--> statement-breakpoint
ALTER TABLE "receipt_readings" ADD COLUMN "input_tokens" integer;--> statement-breakpoint
ALTER TABLE "receipt_readings" ADD COLUMN "output_tokens" integer;--> statement-breakpoint
ALTER TABLE "receipt_readings" ADD CONSTRAINT "receipt_readings_requested_by_user_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "receipt_readings_requested_at_idx" ON "receipt_readings" USING btree ("requested_at");