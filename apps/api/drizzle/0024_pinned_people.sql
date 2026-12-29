CREATE TABLE "pinned_people" (
	"user_id" uuid NOT NULL,
	"pinned_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pinned_people_user_id_pinned_user_id_pk" PRIMARY KEY("user_id","pinned_user_id")
);
--> statement-breakpoint
ALTER TABLE "pinned_people" ADD CONSTRAINT "pinned_people_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pinned_people" ADD CONSTRAINT "pinned_people_pinned_user_id_user_id_fk" FOREIGN KEY ("pinned_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;