CREATE TABLE "study_subject" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_subject_name_not_blank" CHECK (length(trim("study_subject"."name")) > 0)
);
--> statement-breakpoint
ALTER TABLE "note" ADD COLUMN "subject_id" uuid;--> statement-breakpoint
ALTER TABLE "study_subject" ADD CONSTRAINT "study_subject_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "study_subject_user_idx" ON "study_subject" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "note" ADD CONSTRAINT "note_subject_id_study_subject_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."study_subject"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_subject_idx" ON "note" USING btree ("subject_id","created_at");--> statement-breakpoint
UPDATE "user_settings" SET "enabled_modules" = array_append("enabled_modules", 'study')
WHERE "enabled_modules" @> ARRAY['habits', 'calendar_personal', 'calendar_work', 'notes', 'languages'] AND NOT ('study' = ANY("enabled_modules"));
