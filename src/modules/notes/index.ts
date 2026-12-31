import "server-only";
import { env } from "@/shared/config/env";
import { db } from "@/shared/db/client";
import type { ImageStore } from "./application/ports";
import { createNoteUseCases } from "./application/use-cases";
import { createDrizzleNoteRepository } from "./infrastructure/drizzle-note-repository";
import {
  createFileImageStore,
  createUnavailableImageStore,
} from "./infrastructure/file-image-store";
import { createR2ImageStore } from "./infrastructure/r2-image-store";

function imageStore(): ImageStore {
  if (env.R2_NOTES) {
    return createR2ImageStore(env.R2_NOTES);
  }
  if (process.env.VERCEL) {
    return createUnavailableImageStore();
  }
  return createFileImageStore(".local/notas");
}

export const notes = createNoteUseCases(
  createDrizzleNoteRepository(db),
  imageStore(),
);

export type {
  Note,
  NoteImage,
  NoteItem,
  Subject,
} from "./application/ports";
export type {
  ImageContent,
  NoteError,
  NoteUseCases,
} from "./application/use-cases";
export {
  NOTE_BODY_MAX_LENGTH,
  NOTE_TITLE_MAX_LENGTH,
} from "./domain/note";
export { IMAGE_MAX_BYTES, IMAGES_PER_NOTE } from "./domain/note-image";
