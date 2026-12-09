CREATE TABLE "user_entitlements" (
	"user_id" uuid NOT NULL,
	"entitlement" text NOT NULL,
	"source" text NOT NULL,
	"granted_by" text NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	CONSTRAINT "user_entitlements_user_id_entitlement_source_pk" PRIMARY KEY("user_id","entitlement","source")
);
--> statement-breakpoint
ALTER TABLE "user_entitlements" ADD CONSTRAINT "user_entitlements_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;