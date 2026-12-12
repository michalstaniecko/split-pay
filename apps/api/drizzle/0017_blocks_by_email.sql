-- Blocks are keyed by the normalized email, not the user (#160, ADR-0029), so deleting the account no longer lifts the block.
ALTER TABLE "account_blocks" DROP CONSTRAINT "account_blocks_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "account_blocks" ADD COLUMN "email" text;--> statement-breakpoint
-- Existing blocks keep their account's email (the cascade already removed blocks of deleted accounts).
UPDATE "account_blocks" SET "email" = lower(trim("user"."email"))
FROM "user"
WHERE "user"."id" = "account_blocks"."user_id";--> statement-breakpoint
DELETE FROM "account_blocks" WHERE "email" IS NULL;--> statement-breakpoint
ALTER TABLE "account_blocks" DROP CONSTRAINT "account_blocks_pkey";--> statement-breakpoint
ALTER TABLE "account_blocks" DROP COLUMN "user_id";--> statement-breakpoint
ALTER TABLE "account_blocks" ALTER COLUMN "email" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "account_blocks" ADD PRIMARY KEY ("email");
