CREATE TYPE "public"."activity_calendar" AS ENUM('personal', 'work');--> statement-breakpoint
CREATE TYPE "public"."activity_color" AS ENUM('red', 'orange', 'amber', 'green', 'teal', 'sky', 'blue', 'violet', 'pink', 'slate');--> statement-breakpoint
DROP INDEX "activity_user_date_idx";--> statement-breakpoint
DROP INDEX "activity_overdue_idx";--> statement-breakpoint
DROP INDEX "activity_series_user_idx";--> statement-breakpoint
ALTER TABLE "activity" ADD COLUMN "calendar" "activity_calendar" DEFAULT 'personal' NOT NULL;--> statement-breakpoint
ALTER TABLE "activity" ADD COLUMN "color" "activity_color";--> statement-breakpoint
ALTER TABLE "activity_series" ADD COLUMN "calendar" "activity_calendar" DEFAULT 'personal' NOT NULL;--> statement-breakpoint
ALTER TABLE "activity_series" ADD COLUMN "color" "activity_color";--> statement-breakpoint
CREATE INDEX "activity_user_date_idx" ON "activity" USING btree ("user_id","calendar","scheduled_date");--> statement-breakpoint
CREATE INDEX "activity_overdue_idx" ON "activity" USING btree ("user_id","calendar","scheduled_date") WHERE "activity"."completed_at" is null and "activity"."series_id" is null;--> statement-breakpoint
CREATE INDEX "activity_series_user_idx" ON "activity_series" USING btree ("user_id","calendar","starts_on");