import type { NoteContent, NoteItemContent } from "../domain/note";
import type { ImageContentType } from "../domain/note-image";

export type NoteImage = {
  readonly id: string;
  readonly width: number;
  readonly height: number;
};

export type NoteItem = NoteItemContent & {
  readonly id: string;
};

export type Note = Omit<NoteContent, "items"> & {
  readonly id: string;
  readonly items: readonly NoteItem[];
  readonly images: readonly NoteImage[];
  readonly updatedAt: Date;
};

export type Subject = {
  readonly id: string;
  readonly name: string;
  readonly classCount: number;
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
  listNotes(userId: string, limit?: number): Promise<Note[]>;
  findNote(userId: string, noteId: string): Promise<Note | null>;
  insertNote(
    userId: string,
    content: NoteContent,
    subjectId?: string,
  ): Promise<string>;
  listSubjects(userId: string): Promise<Subject[]>;
  findSubject(userId: string, subjectId: string): Promise<Subject | null>;
  insertSubject(userId: string, name: string): Promise<string>;
  renameSubject(
    userId: string,
    subjectId: string,
    name: string,
  ): Promise<boolean>;
  deleteSubject(userId: string, subjectId: string): Promise<string[] | null>;
  listClasses(userId: string, subjectId: string): Promise<Note[]>;
  updateNote(
    userId: string,
    noteId: string,
    content: NoteContent,
  ): Promise<boolean>;
  setItemCompleted(
    userId: string,
    itemId: string,
    completed: boolean,
  ): Promise<boolean>;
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
