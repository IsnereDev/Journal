CREATE TABLE "note_item" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"note_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"text" text NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "note_item_text_not_blank" CHECK (length(trim("note_item"."text")) > 0)
);
--> statement-breakpoint
ALTER TABLE "note_item" ADD CONSTRAINT "note_item_note_id_note_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."note"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_item_note_idx" ON "note_item" USING btree ("note_id","position");