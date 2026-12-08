import type { NoteText } from "../domain/note";
import type { ImageContentType } from "../domain/note-image";

export type NoteImage = {
  readonly id: string;
  readonly width: number;
  readonly height: number;
};

export type Note = NoteText & {
  readonly id: string;
  readonly images: readonly NoteImage[];
  readonly updatedAt: Date;
};

export type StoredImage = {
  readonly id: string;
  readonly noteId: string;
  readonly storageKey: string;
  readonly contentType: ImageContentType;
};

export type NewImage = StoredImage & {
  readonly byteSize: number;
  readonly width: number;
  readonly height: number;
};

export interface NoteRepository {
  listNotes(userId: string): Promise<Note[]>;
  findNote(userId: string, noteId: string): Promise<Note | null>;
  insertNote(userId: string, text: NoteText): Promise<string>;
  updateNote(userId: string, noteId: string, text: NoteText): Promise<boolean>;
  touchNote(noteId: string): Promise<void>;
  deleteNote(userId: string, noteId: string): Promise<string[] | null>;
  insertImage(image: NewImage): Promise<void>;
  findImage(userId: string, imageId: string): Promise<StoredImage | null>;
  deleteImage(imageId: string): Promise<void>;
}

export type ImageObject = {
  readonly bytes: Uint8Array;
};

export interface ImageStore {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<ImageObject | null>;
  delete(key: string): Promise<void>;
}
