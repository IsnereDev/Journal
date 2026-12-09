import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { Executor } from "@/shared/db/client";
import type { Note, NoteRepository, StoredImage } from "../application/ports";
import type { ImageContentType } from "../domain/note-image";
import { note, noteImage } from "./schema";

const noteColumns = {
  id: note.id,
  title: note.title,
  body: note.body,
  updatedAt: note.updatedAt,
};

type NoteRow = {
  id: string;
  title: string;
  body: string;
  updatedAt: Date;
};

const databaseClock = sql`clock_timestamp()`;

export function createDrizzleNoteRepository(db: Executor): NoteRepository {
  async function withImages(rows: NoteRow[]): Promise<Note[]> {
    const noteIds = rows.map((row) => row.id);
    const images = noteIds.length
      ? await db
          .select({
            id: noteImage.id,
            noteId: noteImage.noteId,
            width: noteImage.width,
            height: noteImage.height,
          })
          .from(noteImage)
          .where(inArray(noteImage.noteId, noteIds))
          .orderBy(asc(noteImage.position))
      : [];
    return rows.map((row) => ({
      ...row,
      images: images
        .filter((image) => image.noteId === row.id)
        .map(({ id, width, height }) => ({ id, width, height })),
    }));
  }

  return {
    async listNotes(userId) {
      const rows = await db
        .select(noteColumns)
        .from(note)
        .where(eq(note.userId, userId))
        .orderBy(desc(note.updatedAt), desc(note.id));
      return withImages(rows);
    },

    async findNote(userId, noteId) {
      const rows = await db
        .select(noteColumns)
        .from(note)
        .where(and(eq(note.id, noteId), eq(note.userId, userId)));
      const [found] = await withImages(rows);
      return found ?? null;
    },

    async insertNote(userId, text) {
      const [created] = await db
        .insert(note)
        .values({ userId, ...text })
        .returning({ id: note.id });
      if (!created) {
        throw new Error("No se pudo crear la nota");
      }
      return created.id;
    },

    async updateNote(userId, noteId, text) {
      const updated = await db
        .update(note)
        .set({ ...text, updatedAt: databaseClock })
        .where(and(eq(note.id, noteId), eq(note.userId, userId)))
        .returning({ id: note.id });
      return updated.length > 0;
    },

    async touchNote(noteId) {
      await db
        .update(note)
        .set({ updatedAt: databaseClock })
        .where(eq(note.id, noteId));
    },

    async deleteNote(userId, noteId) {
      const images = await db
        .select({ storageKey: noteImage.storageKey })
        .from(noteImage)
        .innerJoin(note, eq(note.id, noteImage.noteId))
        .where(and(eq(note.id, noteId), eq(note.userId, userId)));
      const deleted = await db
        .delete(note)
        .where(and(eq(note.id, noteId), eq(note.userId, userId)))
        .returning({ id: note.id });
      return deleted.length > 0
        ? images.map((image) => image.storageKey)
        : null;
    },

    async insertImage(image) {
      await db.insert(noteImage).values({
        ...image,
        position: sql`(select coalesce(max(${noteImage.position}), -1) + 1 from ${noteImage} where ${noteImage.noteId} = ${image.noteId})`,
      });
    },

    async findImage(userId, imageId) {
      const [found] = await db
        .select({
          id: noteImage.id,
          noteId: noteImage.noteId,
          storageKey: noteImage.storageKey,
          contentType: noteImage.contentType,
        })
        .from(noteImage)
        .innerJoin(note, eq(note.id, noteImage.noteId))
        .where(and(eq(noteImage.id, imageId), eq(note.userId, userId)));
      if (!found) {
        return null;
      }
      const image: StoredImage = {
        ...found,
        contentType: found.contentType as ImageContentType,
      };
      return image;
    },

    async deleteImage(imageId) {
      await db.delete(noteImage).where(eq(noteImage.id, imageId));
    },
  };
}
