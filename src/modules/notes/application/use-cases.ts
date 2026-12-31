import { err, ok, type Result } from "@/shared/domain/result";
import {
  type NoteContent,
  type NoteContentError,
  normalizeNote,
} from "../domain/note";
import {
  IMAGES_PER_NOTE,
  type ImageContentType,
  type ImageError,
  validateImage,
} from "../domain/note-image";
import {
  canAddSubject,
  normalizeSubjectName,
  type SubjectError,
} from "../domain/subject";
import type { ImageStore, Note, NoteRepository, Subject } from "./ports";

export type NoteError =
  | "not_found"
  | "too_many_images"
  | "invalid_size"
  | "too_many_subjects"
  | SubjectError
  | NoteContentError
  | ImageError;

export type NewImageInput = {
  readonly bytes: Uint8Array;
  readonly width: number;
  readonly height: number;
};

export type ImageContent = {
  readonly bytes: Uint8Array;
  readonly contentType: ImageContentType;
};

const MAX_DIMENSION = 10_000;

function isDimension(value: number): boolean {
  return Number.isInteger(value) && value > 0 && value <= MAX_DIMENSION;
}

function storageKey(userId: string, imageId: string): string {
  return `notas/${userId}/${imageId}`;
}

export function createNoteUseCases(notes: NoteRepository, store: ImageStore) {
  async function deleteObjects(keys: readonly string[]): Promise<void> {
    await Promise.allSettled(keys.map((key) => store.delete(key)));
  }

  function listNotes(userId: string): Promise<Note[]> {
    return notes.listNotes(userId);
  }

  function listRecentNotes(userId: string, limit: number): Promise<Note[]> {
    return notes.listNotes(userId, limit);
  }

  async function createNote(
    userId: string,
    input: NoteContent,
  ): Promise<Result<string, NoteError>> {
    const content = normalizeNote(input);
    if (!content.ok) {
      return content;
    }
    return ok(await notes.insertNote(userId, content.value));
  }

  async function updateNote(
    userId: string,
    noteId: string,
    input: NoteContent,
  ): Promise<Result<void, NoteError>> {
    const content = normalizeNote(input);
    if (!content.ok) {
      return content;
    }
    const updated = await notes.updateNote(userId, noteId, content.value);
    return updated ? ok() : err("not_found");
  }

  async function setItemCompleted(
    userId: string,
    itemId: string,
    completed: boolean,
  ): Promise<Result<void, NoteError>> {
    const updated = await notes.setItemCompleted(userId, itemId, completed);
    return updated ? ok() : err("not_found");
  }

  async function deleteNote(
    userId: string,
    noteId: string,
  ): Promise<Result<void, NoteError>> {
    const keys = await notes.deleteNote(userId, noteId);
    if (!keys) {
      return err("not_found");
    }
    await deleteObjects(keys);
    return ok();
  }

  async function addImage(
    userId: string,
    noteId: string,
    input: NewImageInput,
  ): Promise<Result<string, NoteError>> {
    if (!isDimension(input.width) || !isDimension(input.height)) {
      return err("invalid_size");
    }
    const target = await notes.findNote(userId, noteId);
    if (!target) {
      return err("not_found");
    }
    if (target.images.length >= IMAGES_PER_NOTE) {
      return err("too_many_images");
    }
    const image = validateImage(input.bytes);
    if (!image.ok) {
      return image;
    }
    const id = crypto.randomUUID();
    const key = storageKey(userId, id);
    await store.put(key, input.bytes, image.value.contentType);
    try {
      await notes.insertImage({
        id,
        noteId,
        storageKey: key,
        contentType: image.value.contentType,
        byteSize: input.bytes.length,
        width: input.width,
        height: input.height,
      });
    } catch (error) {
      await deleteObjects([key]);
      throw error;
    }
    await notes.touchNote(noteId);
    return ok(id);
  }

  async function removeImage(
    userId: string,
    imageId: string,
  ): Promise<Result<void, NoteError>> {
    const image = await notes.findImage(userId, imageId);
    if (!image) {
      return err("not_found");
    }
    await notes.deleteImage(image.id);
    await deleteObjects([image.storageKey]);
    await notes.touchNote(image.noteId);
    return ok();
  }

  async function getImage(
    userId: string,
    imageId: string,
  ): Promise<ImageContent | null> {
    const image = await notes.findImage(userId, imageId);
    if (!image) {
      return null;
    }
    const stored = await store.get(image.storageKey);
    return stored
      ? { bytes: stored.bytes, contentType: image.contentType }
      : null;
  }

  function listSubjects(userId: string): Promise<Subject[]> {
    return notes.listSubjects(userId);
  }

  async function getSubject(
    userId: string,
    subjectId: string,
  ): Promise<{ subject: Subject; classes: Note[] } | null> {
    const subject = await notes.findSubject(userId, subjectId);
    if (!subject) {
      return null;
    }
    return { subject, classes: await notes.listClasses(userId, subjectId) };
  }

  async function createSubject(
    userId: string,
    name: string,
  ): Promise<Result<string, NoteError>> {
    const cleaned = normalizeSubjectName(name);
    if (!cleaned.ok) {
      return cleaned;
    }
    const existing = await notes.listSubjects(userId);
    if (!canAddSubject(existing.length)) {
      return err("too_many_subjects");
    }
    return ok(await notes.insertSubject(userId, cleaned.value));
  }

  async function renameSubject(
    userId: string,
    subjectId: string,
    name: string,
  ): Promise<Result<void, NoteError>> {
    const cleaned = normalizeSubjectName(name);
    if (!cleaned.ok) {
      return cleaned;
    }
    const renamed = await notes.renameSubject(userId, subjectId, cleaned.value);
    return renamed ? ok() : err("not_found");
  }

  async function deleteSubject(
    userId: string,
    subjectId: string,
  ): Promise<Result<void, NoteError>> {
    const keys = await notes.deleteSubject(userId, subjectId);
    if (!keys) {
      return err("not_found");
    }
    await deleteObjects(keys);
    return ok();
  }

  async function createClass(
    userId: string,
    subjectId: string,
    input: NoteContent,
  ): Promise<Result<string, NoteError>> {
    const content = normalizeNote(input);
    if (!content.ok) {
      return content;
    }
    if (!(await notes.findSubject(userId, subjectId))) {
      return err("not_found");
    }
    return ok(await notes.insertNote(userId, content.value, subjectId));
  }

  return {
    listSubjects,
    getSubject,
    createSubject,
    renameSubject,
    deleteSubject,
    createClass,
    listNotes,
    listRecentNotes,
    createNote,
    updateNote,
    setItemCompleted,
    deleteNote,
    addImage,
    removeImage,
    getImage,
  };
}

export type NoteUseCases = ReturnType<typeof createNoteUseCases>;
