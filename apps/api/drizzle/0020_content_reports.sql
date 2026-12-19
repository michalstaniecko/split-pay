-- Photo reports become content reports (#220): renames only, so open and closed reports keep their rows.
ALTER TABLE "photo_reports" RENAME TO "content_reports";--> statement-breakpoint
ALTER TABLE "content_reports" RENAME CONSTRAINT "photo_reports_pkey" TO "content_reports_pkey";--> statement-breakpoint
ALTER TABLE "content_reports" RENAME COLUMN "photo_id" TO "target_id";--> statement-breakpoint
ALTER TABLE "content_reports" RENAME COLUMN "photo_kind" TO "kind";--> statement-breakpoint
ALTER TABLE "content_reports" RENAME CONSTRAINT "photo_reports_reported_user_id_user_id_fk" TO "content_reports_reported_user_id_user_id_fk";--> statement-breakpoint
ALTER TABLE "content_reports" RENAME CONSTRAINT "photo_reports_reporter_id_user_id_fk" TO "content_reports_reporter_id_user_id_fk";--> statement-breakpoint
ALTER INDEX "photo_reports_photo_id_idx" RENAME TO "content_reports_target_id_idx";--> statement-breakpoint
ALTER INDEX "photo_reports_resolved_at_idx" RENAME TO "content_reports_resolved_at_idx";--> statement-breakpoint
ALTER TABLE "content_reports" ADD COLUMN "group_id" uuid;--> statement-breakpoint
ALTER TABLE "content_reports" ADD COLUMN "snapshot" jsonb;
