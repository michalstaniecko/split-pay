-- In-app notices (ADR-0033, #239), inserted with SQL until the admin panel has a form (runbook).
CREATE TABLE "app_notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"max_version" text NOT NULL,
	"min_version" text,
	"platforms" text[] NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"presentation" text NOT NULL,
	"dismissible" boolean NOT NULL,
	"action" jsonb,
	"text" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
