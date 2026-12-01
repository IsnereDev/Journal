import { datesBetween, type IsoDate } from "@/shared/domain/local-date";
import { appliesOn, type Habit, isCompletedOn } from "./habit";

export type Completion = {
  readonly done: number;
  readonly applicable: number;
  readonly percent: number | null;
};

const EMPTY: Completion = { done: 0, applicable: 0, percent: null };

export function completionOf(done: number, applicable: number): Completion {
  if (applicable === 0) {
    return EMPTY;
  }
  return { done, applicable, percent: Math.round((done / applicable) * 100) };
}

export function dayCompletion(
  habits: readonly Habit[],
  date: IsoDate,
): Completion {
  const applicable = habits.filter((habit) => appliesOn(habit, date));
  const done = applicable.filter((habit) => isCompletedOn(habit, date));
  return completionOf(done.length, applicable.length);
}

export function countsOn(habit: Habit, date: IsoDate, today: IsoDate): boolean {
  if (date > today || !appliesOn(habit, date)) {
    return false;
  }
  return date < today || isCompletedOn(habit, date);
}

export function evaluatedDates(
  habit: Habit,
  from: IsoDate,
  to: IsoDate,
  today: IsoDate,
): IsoDate[] {
  return datesBetween(from, to).filter((date) => countsOn(habit, date, today));
}

export function habitCompletion(
  habit: Habit,
  from: IsoDate,
  to: IsoDate,
  today: IsoDate,
): Completion {
  const dates = evaluatedDates(habit, from, to, today);
  const done = dates.filter((date) => isCompletedOn(habit, date));
  return completionOf(done.length, dates.length);
}

export function longestStreak(
  habit: Habit,
  from: IsoDate,
  to: IsoDate,
  today: IsoDate,
): number {
  let longest = 0;
  let current = 0;
  for (const date of evaluatedDates(habit, from, to, today)) {
    current = isCompletedOn(habit, date) ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}
