-- Photo reports become content reports (#220): a report is about a photo, an entry, a member or a group. Existing rows are photo reports.
ALTER TABLE "photo_reports" RENAME TO "content_reports";--> statement-breakpoint
ALTER TABLE "content_reports" RENAME CONSTRAINT "photo_reports_pkey" TO "content_reports_pkey";--> statement-breakpoint
ALTER TABLE "content_reports" RENAME CONSTRAINT "photo_reports_reported_user_id_user_id_fk" TO "content_reports_reported_user_id_user_id_fk";--> statement-breakpoint
ALTER TABLE "content_reports" RENAME CONSTRAINT "photo_reports_reporter_id_user_id_fk" TO "content_reports_reporter_id_user_id_fk";--> statement-breakpoint
ALTER TABLE "content_reports" RENAME COLUMN "photo_id" TO "target_id";--> statement-breakpoint
ALTER TABLE "content_reports" ALTER COLUMN "photo_kind" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "content_reports" ADD COLUMN "target_kind" text;--> statement-breakpoint
UPDATE "content_reports" SET "target_kind" = 'photo';--> statement-breakpoint
ALTER TABLE "content_reports" ALTER COLUMN "target_kind" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "content_reports" ADD COLUMN "group_id" uuid;--> statement-breakpoint
-- Receipt reports remember their group, like the new kinds; avatars have none.
UPDATE "content_reports" SET "group_id" = "photos"."group_id"
FROM "photos"
WHERE "photos"."id" = "content_reports"."target_id";--> statement-breakpoint
ALTER TABLE "content_reports" ADD COLUMN "snapshot" jsonb;--> statement-breakpoint
DROP INDEX "photo_reports_photo_id_idx";--> statement-breakpoint
ALTER INDEX "photo_reports_resolved_at_idx" RENAME TO "content_reports_resolved_at_idx";--> statement-breakpoint
CREATE INDEX "content_reports_target_idx" ON "content_reports" USING btree ("target_kind","target_id");
