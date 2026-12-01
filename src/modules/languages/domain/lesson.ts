import { type IsoDate, startOfWeek } from "@/shared/domain/local-date";
import { err, ok, type Result } from "@/shared/domain/result";

export type LessonSummary = {
  readonly id: string;
  readonly title: string;
  readonly weekStart: IsoDate;
  readonly position: number;
  readonly completedDates: readonly IsoDate[];
};

export type LessonError =
  | "invalid_title"
  | "empty_content"
  | "content_too_large";

export const LESSON_MAX_BYTES = 2 * 1024 * 1024;
const TITLE_MAX_LENGTH = 120;

function byWeekThenPosition(a: LessonSummary, b: LessonSummary): number {
  return a.weekStart === b.weekStart
    ? a.position - b.position
    : a.weekStart.localeCompare(b.weekStart);
}

export function lessonForToday(
  lessons: readonly LessonSummary[],
  today: IsoDate,
): LessonSummary | null {
  const thisWeek = startOfWeek(today);
  const available = lessons
    .filter((lesson) => lesson.weekStart <= thisWeek)
    .toSorted(byWeekThenPosition);
  const currentWeek = available.filter(
    (lesson) => lesson.weekStart === thisWeek,
  );

  const pending = currentWeek.find(
    (lesson) => !lesson.completedDates.includes(today),
  );
  return pending ?? currentWeek[0] ?? available.at(-1) ?? null;
}

export function validateLesson(input: {
  title: string;
  html: string;
}): Result<{ title: string; html: string }, LessonError> {
  const title = input.title.trim();
  if (title.length === 0 || title.length > TITLE_MAX_LENGTH) {
    return err("invalid_title");
  }
  if (input.html.trim().length === 0) {
    return err("empty_content");
  }
  if (new TextEncoder().encode(input.html).length > LESSON_MAX_BYTES) {
    return err("content_too_large");
  }
  return ok({ title, html: input.html });
}
