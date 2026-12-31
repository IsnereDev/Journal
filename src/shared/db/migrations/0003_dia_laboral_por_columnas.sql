CREATE TABLE "activity_column" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"calendar" "activity_calendar" NOT NULL,
	"name" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_column_name_not_blank" CHECK (length(trim("activity_column"."name")) > 0)
);
--> statement-breakpoint
ALTER TABLE "activity" ADD COLUMN "column_id" uuid;--> statement-breakpoint
ALTER TABLE "activity_column" ADD CONSTRAINT "activity_column_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_column_user_idx" ON "activity_column" USING btree ("user_id","calendar");--> statement-breakpoint
ALTER TABLE "activity" ADD CONSTRAINT "activity_column_id_activity_column_id_fk" FOREIGN KEY ("column_id") REFERENCES "public"."activity_column"("id") ON DELETE set null ON UPDATE no action;