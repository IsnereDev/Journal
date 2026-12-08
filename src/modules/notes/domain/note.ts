import { err, ok, type Result } from "@/shared/domain/result";

export const NOTE_TITLE_MAX_LENGTH = 120;
export const NOTE_BODY_MAX_LENGTH = 20_000;

export type NoteText = {
  readonly title: string;
  readonly body: string;
};

export type NoteTextError = "invalid_title" | "body_too_long";

export function normalizeNote(
  input: NoteText,
): Result<NoteText, NoteTextError> {
  const title = input.title.trim();
  const body = input.body.trimEnd();
  if (title.length > NOTE_TITLE_MAX_LENGTH) {
    return err("invalid_title");
  }
  if (body.length > NOTE_BODY_MAX_LENGTH) {
    return err("body_too_long");
  }
  return ok({ title, body });
}
