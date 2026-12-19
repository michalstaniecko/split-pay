-- Members redacted before #220's follow-up kept the "Deleted user" marker (null); give them "—" like redacted entries and groups.
UPDATE "members" SET "display_name" = '—'
WHERE "display_name" IS NULL
  AND "id" IN (SELECT "target_id" FROM "admin_actions" WHERE "action" = 'member.redact');--> statement-breakpoint
UPDATE "claims" SET "claimer_name" = '—'
WHERE "claimer_name" IS NULL
  AND "member_id" IN (SELECT "target_id" FROM "admin_actions" WHERE "action" = 'member.redact');--> statement-breakpoint
UPDATE "changes" SET "before" = jsonb_set("before", '{displayName}', '"—"')
WHERE jsonb_typeof("before" -> 'displayName') = 'null'
  AND "kind" IN ('member.add', 'member.join', 'member.rename')
  AND "target_id" IN (SELECT "target_id" FROM "admin_actions" WHERE "action" = 'member.redact');--> statement-breakpoint
UPDATE "changes" SET "after" = jsonb_set("after", '{displayName}', '"—"')
WHERE jsonb_typeof("after" -> 'displayName') = 'null'
  AND "kind" IN ('member.add', 'member.join', 'member.rename')
  AND "target_id" IN (SELECT "target_id" FROM "admin_actions" WHERE "action" = 'member.redact');
