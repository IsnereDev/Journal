import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Executor } from "@/shared/db/client";
import type {
  Note,
  NoteRepository,
  StoredImage,
  Subject,
} from "../application/ports";
import type { NoteItemContent } from "../domain/note";
import type { ImageContentType } from "../domain/note-image";
import { note, noteImage, noteItem, studySubject } from "./schema";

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
  async function withDetails(rows: NoteRow[]): Promise<Note[]> {
    const noteIds = rows.map((row) => row.id);
    const items = noteIds.length
      ? await db
          .select({
            id: noteItem.id,
            noteId: noteItem.noteId,
            text: noteItem.text,
            completed: noteItem.completed,
          })
          .from(noteItem)
          .where(inArray(noteItem.noteId, noteIds))
          .orderBy(asc(noteItem.position))
      : [];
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
      items: items
        .filter((item) => item.noteId === row.id)
        .map(({ id, text, completed }) => ({ id, text, completed })),
      images: images
        .filter((image) => image.noteId === row.id)
        .map(({ id, width, height }) => ({ id, width, height })),
    }));
  }

  async function insertItems(
    executor: Executor,
    noteId: string,
    items: readonly NoteItemContent[],
  ): Promise<void> {
    if (items.length > 0) {
      await executor
        .insert(noteItem)
        .values(items.map((item, position) => ({ noteId, position, ...item })));
    }
  }

  const ownedSubject = (userId: string, subjectId: string) =>
    and(eq(studySubject.id, subjectId), eq(studySubject.userId, userId));

  async function subjectsWhere(
    condition: ReturnType<typeof and>,
  ): Promise<Subject[]> {
    return db
      .select({
        id: studySubject.id,
        name: studySubject.name,
        classCount: count(note.id),
      })
      .from(studySubject)
      .leftJoin(note, eq(note.subjectId, studySubject.id))
      .where(condition)
      .groupBy(studySubject.id)
      .orderBy(asc(studySubject.createdAt), asc(studySubject.id));
  }

  return {
    async listSubjects(userId) {
      return subjectsWhere(and(eq(studySubject.userId, userId)));
    },

    async findSubject(userId, subjectId) {
      const [found] = await subjectsWhere(ownedSubject(userId, subjectId));
      return found ?? null;
    },

    async insertSubject(userId, name) {
      const [created] = await db
        .insert(studySubject)
        .values({ userId, name })
        .returning({ id: studySubject.id });
      if (!created) {
        throw new Error("No se pudo crear la materia");
      }
      return created.id;
    },

    async renameSubject(userId, subjectId, name) {
      const renamed = await db
        .update(studySubject)
        .set({ name })
        .where(ownedSubject(userId, subjectId))
        .returning({ id: studySubject.id });
      return renamed.length > 0;
    },

    async deleteSubject(userId, subjectId) {
      const images = await db
        .select({ storageKey: noteImage.storageKey })
        .from(noteImage)
        .innerJoin(note, eq(note.id, noteImage.noteId))
        .where(and(eq(note.subjectId, subjectId), eq(note.userId, userId)));
      const deleted = await db
        .delete(studySubject)
        .where(ownedSubject(userId, subjectId))
        .returning({ id: studySubject.id });
      return deleted.length > 0
        ? images.map((image) => image.storageKey)
        : null;
    },

    async listClasses(userId, subjectId) {
      const rows = await db
        .select(noteColumns)
        .from(note)
        .where(and(eq(note.userId, userId), eq(note.subjectId, subjectId)))
        .orderBy(asc(note.createdAt), asc(note.id));
      return withDetails(rows);
    },

    async listNotes(userId, limit) {
      const newestFirst = db
        .select(noteColumns)
        .from(note)
        .where(and(eq(note.userId, userId), isNull(note.subjectId)))
        .orderBy(desc(note.updatedAt), desc(note.id));
      const rows = await (limit === undefined
        ? newestFirst
        : newestFirst.limit(limit));
      return withDetails(rows);
    },

    async findNote(userId, noteId) {
      const rows = await db
        .select(noteColumns)
        .from(note)
        .where(and(eq(note.id, noteId), eq(note.userId, userId)));
      const [found] = await withDetails(rows);
      return found ?? null;
    },

    async insertNote(userId, { title, body, items }, subjectId) {
      return db.transaction(async (tx) => {
        const [created] = await tx
          .insert(note)
          .values({ userId, title, body, subjectId: subjectId ?? null })
          .returning({ id: note.id });
        if (!created) {
          throw new Error("No se pudo crear la nota");
        }
        await insertItems(tx, created.id, items);
        return created.id;
      });
    },

    async updateNote(userId, noteId, { title, body, items }) {
      return db.transaction(async (tx) => {
        const updated = await tx
          .update(note)
          .set({ title, body, updatedAt: databaseClock })
          .where(and(eq(note.id, noteId), eq(note.userId, userId)))
          .returning({ id: note.id });
        if (updated.length === 0) {
          return false;
        }
        await tx.delete(noteItem).where(eq(noteItem.noteId, noteId));
        await insertItems(tx, noteId, items);
        return true;
      });
    },

    async setItemCompleted(userId, itemId, completed) {
      const owned = db
        .select({ id: note.id })
        .from(note)
        .where(eq(note.userId, userId));
      const updated = await db
        .update(noteItem)
        .set({ completed })
        .where(and(eq(noteItem.id, itemId), inArray(noteItem.noteId, owned)))
        .returning({ id: noteItem.id });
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
