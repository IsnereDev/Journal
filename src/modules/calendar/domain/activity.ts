import type { IsoDate } from "@/shared/domain/local-date";
import { err, ok, type Result } from "@/shared/domain/result";

export type Importance = "important" | "normal" | "low";

export const IMPORTANCE_LEVELS: readonly Importance[] = [
  "important",
  "normal",
  "low",
];

export type Subtask = {
  readonly title: string;
  readonly position: number;
  readonly completed: boolean;
};

export type ActivityContent = {
  readonly title: string;
  readonly icon: string | null;
  readonly notes: string | null;
  readonly importance: Importance | null;
  readonly startTime: string | null;
  readonly endTime: string | null;
};

export type Activity = ActivityContent & {
  readonly id: string;
  readonly scheduledDate: IsoDate | null;
  readonly position: number | null;
  readonly completed: boolean;
  readonly seriesId: string | null;
  readonly occurrenceDate: IsoDate | null;
  readonly cancelled: boolean;
  readonly createdAt: string;
  readonly subtasks: readonly Subtask[];
};

export type Series = ActivityContent & {
  readonly id: string;
  readonly rrule: string;
  readonly startsOn: IsoDate;
  readonly endsOn: IsoDate | null;
  readonly createdAt: string;
  readonly subtaskTitles: readonly string[];
};

export type ContentError = "invalid_title" | "invalid_time";

const TITLE_MAX_LENGTH = 120;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function normalizeTime(
  time: string | null,
): Result<string | null, ContentError> {
  if (time === null || time === "") {
    return ok(null);
  }
  const shortened = time.slice(0, 5);
  return TIME_PATTERN.test(shortened) ? ok(shortened) : err("invalid_time");
}

export function normalizeContent(
  content: ActivityContent,
): Result<ActivityContent, ContentError> {
  const title = content.title.trim();
  if (title.length === 0 || title.length > TITLE_MAX_LENGTH) {
    return err("invalid_title");
  }
  const startTime = normalizeTime(content.startTime);
  const endTime = normalizeTime(content.endTime);
  if (!startTime.ok) {
    return startTime;
  }
  if (!endTime.ok) {
    return endTime;
  }
  const endWithoutStart = endTime.value !== null && startTime.value === null;
  const endBeforeStart =
    endTime.value !== null &&
    startTime.value !== null &&
    endTime.value <= startTime.value;
  if (endWithoutStart || endBeforeStart) {
    return err("invalid_time");
  }
  return ok({
    title,
    icon: content.icon?.trim() || null,
    notes: content.notes?.trim() || null,
    importance: content.importance,
    startTime: startTime.value,
    endTime: endTime.value,
  });
}

export function isOverdue(activity: Activity, today: IsoDate): boolean {
  return (
    activity.seriesId === null &&
    !activity.completed &&
    activity.scheduledDate !== null &&
    activity.scheduledDate < today
  );
}
