import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/modules/identity/infrastructure/auth-schema";
import { auditColumns, primaryId } from "@/shared/db/columns";

export const note = pgTable(
  "note",
  {
    id: primaryId(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull().default(""),
    body: text("body").notNull().default(""),
    ...auditColumns,
  },
  (table) => [index("note_user_idx").on(table.userId, table.updatedAt)],
);

export const noteImage = pgTable(
  "note_image",
  {
    id: uuid("id").primaryKey(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => note.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    storageKey: text("storage_key").notNull().unique(),
    contentType: text("content_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("note_image_note_idx").on(table.noteId, table.position),
    check(
      "note_image_content_type_valid",
      sql`${table.contentType} in ('image/webp', 'image/jpeg', 'image/png')`,
    ),
  ],
);

export const noteItem = pgTable(
  "note_item",
  {
    id: primaryId(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => note.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
    completed: boolean("completed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("note_item_note_idx").on(table.noteId, table.position),
    check("note_item_text_not_blank", sql`length(trim(${table.text})) > 0`),
  ],
);
