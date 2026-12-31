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
import type { ImageStore, Note, NoteRepository } from "./ports";

export type NoteError =
  | "not_found"
  | "too_many_images"
  | "invalid_size"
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

  return {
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
