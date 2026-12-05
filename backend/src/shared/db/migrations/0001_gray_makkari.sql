CREATE TABLE "user_custom_themes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(32) NOT NULL,
	"palette" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_custom_themes_palette_chk" CHECK (jsonb_typeof("user_custom_themes"."palette") = 'object')
);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "preferred_theme" SET DATA TYPE varchar(64);--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "preferred_theme" SET DEFAULT 'stealth';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "preferences" jsonb DEFAULT '{"showLiveWpm":false,"showLiveAccuracy":false,"smoothCaret":"medium","caretStyle":"line","focusDimming":true,"raceTrackPosition":"top"}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "user_custom_themes" ADD CONSTRAINT "user_custom_themes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_custom_themes_user_idx" ON "user_custom_themes" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_custom_themes_user_name_uidx" ON "user_custom_themes" USING btree ("user_id",LOWER("name"));