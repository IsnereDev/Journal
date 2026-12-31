import { err, ok, type Result } from "@/shared/domain/result";

export const SUBJECT_NAME_MAX_LENGTH = 80;
export const MAX_SUBJECTS = 50;

export type SubjectError = "invalid_subject_name";

export function normalizeSubjectName(
  name: string,
): Result<string, SubjectError> {
  const trimmed = name.trim();
  return trimmed.length === 0 || trimmed.length > SUBJECT_NAME_MAX_LENGTH
    ? err("invalid_subject_name")
    : ok(trimmed);
}

export function canAddSubject(existing: number): boolean {
  return existing < MAX_SUBJECTS;
}
