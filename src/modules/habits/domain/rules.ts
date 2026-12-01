import type { IsoDate, Weekday } from "@/shared/domain/local-date";
import { err, ok, type Result } from "@/shared/domain/result";
import { appliesOn, type Habit, type Schedule } from "./habit";

export type ToggleError = "future_date" | "not_applicable";
export type ScheduleChange = "none" | "replace_current" | "start_new";

const NAME_MAX_LENGTH = 60;

export function checkCanMark(
  habit: Habit,
  date: IsoDate,
  today: IsoDate,
): Result<void, ToggleError> {
  if (date > today) {
    return err("future_date");
  }
  return appliesOn(habit, date) ? ok() : err("not_applicable");
}

export function normalizeWeekdays(
  weekdays: readonly number[],
): Result<Weekday[], "invalid_weekdays"> {
  const unique = [...new Set(weekdays)].toSorted((a, b) => a - b);
  const allValid = unique.every(
    (weekday) => Number.isInteger(weekday) && weekday >= 1 && weekday <= 7,
  );
  if (unique.length === 0 || !allValid) {
    return err("invalid_weekdays");
  }
  return ok(unique as Weekday[]);
}

export function normalizeName(name: string): Result<string, "invalid_name"> {
  const trimmed = name.trim();
  if (trimmed.length === 0 || trimmed.length > NAME_MAX_LENGTH) {
    return err("invalid_name");
  }
  return ok(trimmed);
}

export function planScheduleChange(
  current: Schedule | undefined,
  weekdays: readonly Weekday[],
  today: IsoDate,
): ScheduleChange {
  if (!current) {
    return "start_new";
  }
  const unchanged =
    current.weekdays.length === weekdays.length &&
    current.weekdays.every((weekday) => weekdays.includes(weekday));
  if (unchanged) {
    return "none";
  }
  return current.effectiveFrom === today ? "replace_current" : "start_new";
}
