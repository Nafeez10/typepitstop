CREATE TABLE "email_verification_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "email_verification_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "guest_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"display_name" varchar(32) NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "password_reset_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "password_reset_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "refresh_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"replaced_by_token_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refresh_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" varchar(32) NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	"is_email_verified" boolean DEFAULT false NOT NULL,
	"preferred_theme" varchar(32) DEFAULT 'serika-dark' NOT NULL,
	"preferred_indicator" varchar(16) DEFAULT 'percentage' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "typing_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"race_id" uuid,
	"mode" varchar(16) NOT NULL,
	"mode_value" integer NOT NULL,
	"punctuation" boolean DEFAULT false NOT NULL,
	"numbers" boolean DEFAULT false NOT NULL,
	"wpm" numeric(6, 2) NOT NULL,
	"raw_wpm" numeric(6, 2) NOT NULL,
	"accuracy" numeric(5, 2) NOT NULL,
	"consistency" numeric(5, 2) NOT NULL,
	"char_correct" integer NOT NULL,
	"char_incorrect" integer NOT NULL,
	"char_extra" integer NOT NULL,
	"char_missed" integer NOT NULL,
	"duration_ms" integer NOT NULL,
	"wpm_timeline" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_personal_best" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "typing_results_metrics_chk" CHECK ("typing_results"."wpm" >= 0 AND "typing_results"."accuracy" >= 0 AND "typing_results"."accuracy" <= 100 AND "typing_results"."duration_ms" > 0)
);
--> statement-breakpoint
CREATE TABLE "user_stats_summary" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"tests_started" integer DEFAULT 0 NOT NULL,
	"tests_completed" integer DEFAULT 0 NOT NULL,
	"races_played" integer DEFAULT 0 NOT NULL,
	"races_won" integer DEFAULT 0 NOT NULL,
	"total_time_typing_ms" bigint DEFAULT 0 NOT NULL,
	"avg_wpm" numeric(6, 2) DEFAULT '0' NOT NULL,
	"best_wpm" numeric(6, 2) DEFAULT '0' NOT NULL,
	"avg_accuracy" numeric(5, 2) DEFAULT '0' NOT NULL,
	"personal_bests" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "race_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"race_id" uuid NOT NULL,
	"player_key" varchar(64) NOT NULL,
	"user_id" uuid,
	"guest_session_id" uuid,
	"display_name" varchar(32) NOT NULL,
	"final_wpm" numeric(6, 2) NOT NULL,
	"raw_wpm" numeric(6, 2) NOT NULL,
	"accuracy" numeric(5, 2) NOT NULL,
	"rank" integer NOT NULL,
	"progress_pct" numeric(5, 2) NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "race_participants_identity_chk" CHECK (("race_participants"."user_id" IS NOT NULL) OR ("race_participants"."guest_session_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "races" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_code" varchar(8) NOT NULL,
	"mode" varchar(16) NOT NULL,
	"mode_value" integer NOT NULL,
	"word_count" integer NOT NULL,
	"status" varchar(16) NOT NULL,
	"winner_player_key" varchar(64),
	"winner_wpm" numeric(6, 2),
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "email_verification_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "typing_results" ADD CONSTRAINT "typing_results_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_stats_summary" ADD CONSTRAINT "user_stats_summary_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_participants" ADD CONSTRAINT "race_participants_race_id_races_id_fk" FOREIGN KEY ("race_id") REFERENCES "public"."races"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "email_verification_tokens_user_idx" ON "email_verification_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "email_verification_tokens_expires_idx" ON "email_verification_tokens" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "guest_sessions_expires_idx" ON "guest_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "password_reset_tokens_user_idx" ON "password_reset_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "password_reset_tokens_expires_idx" ON "password_reset_tokens" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "refresh_tokens_user_idx" ON "refresh_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_family_idx" ON "refresh_tokens" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_expires_idx" ON "refresh_tokens" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_lower_uidx" ON "users" USING btree (LOWER("email"));--> statement-breakpoint
CREATE UNIQUE INDEX "users_username_lower_uidx" ON "users" USING btree (LOWER("username"));--> statement-breakpoint
CREATE INDEX "typing_results_user_created_idx" ON "typing_results" USING btree ("user_id","created_at" desc);--> statement-breakpoint
CREATE UNIQUE INDEX "typing_results_race_user_uidx" ON "typing_results" USING btree ("race_id","user_id") WHERE "typing_results"."race_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "race_participants_race_player_uidx" ON "race_participants" USING btree ("race_id","player_key");--> statement-breakpoint
CREATE INDEX "races_room_code_created_idx" ON "races" USING btree ("room_code","created_at" desc);--> statement-breakpoint
ALTER TABLE "typing_results" ADD CONSTRAINT "typing_results_race_id_races_id_fk" FOREIGN KEY ("race_id") REFERENCES "public"."races"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_participants" ADD CONSTRAINT "race_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "race_participants" ADD CONSTRAINT "race_participants_guest_session_id_guest_sessions_id_fk" FOREIGN KEY ("guest_session_id") REFERENCES "public"."guest_sessions"("id") ON DELETE set null ON UPDATE no action;