import { err, ok, type Result } from "@/shared/domain/result";

export const NOTE_TITLE_MAX_LENGTH = 120;
export const NOTE_BODY_MAX_LENGTH = 20_000;
export const NOTE_ITEM_MAX_LENGTH = 200;
export const ITEMS_PER_NOTE = 100;

export type NoteItemContent = {
  readonly text: string;
  readonly completed: boolean;
};

export type NoteContent = {
  readonly title: string;
  readonly body: string;
  readonly items: readonly NoteItemContent[];
};

export type NoteContentError =
  | "invalid_title"
  | "body_too_long"
  | "invalid_item"
  | "too_many_items";

export function normalizeNote(
  input: NoteContent,
): Result<NoteContent, NoteContentError> {
  const title = input.title.trim();
  const body = input.body.trimEnd();
  const items = input.items
    .map((item) => ({ text: item.text.trim(), completed: item.completed }))
    .filter((item) => item.text.length > 0);
  if (title.length > NOTE_TITLE_MAX_LENGTH) {
    return err("invalid_title");
  }
  if (body.length > NOTE_BODY_MAX_LENGTH) {
    return err("body_too_long");
  }
  if (items.some((item) => item.text.length > NOTE_ITEM_MAX_LENGTH)) {
    return err("invalid_item");
  }
  if (items.length > ITEMS_PER_NOTE) {
    return err("too_many_items");
  }
  return ok({ title, body, items });
}
