import type { IsoDate, Weekday } from "@/shared/domain/local-date";
import type { Habit } from "../domain/habit";

export type DateRange = {
  readonly from: IsoDate;
  readonly to: IsoDate;
};

export type NewHabit = {
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
  readonly weekdays: readonly Weekday[];
  readonly startedOn: IsoDate;
};

export type HabitDetails = {
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
};

export type EntrySource = "manual" | "language";

export interface HabitRepository {
  inTransaction<T>(work: (habits: HabitRepository) => Promise<T>): Promise<T>;
  listWithEntries(userId: string, range: DateRange): Promise<Habit[]>;
  findById(userId: string, habitId: string): Promise<Habit | null>;
  create(userId: string, habit: NewHabit): Promise<string>;
  updateDetails(
    userId: string,
    habitId: string,
    details: HabitDetails,
  ): Promise<void>;
  markCompleted(
    habitId: string,
    date: IsoDate,
    source: EntrySource,
  ): Promise<void>;
  unmarkCompleted(habitId: string, date: IsoDate): Promise<void>;
  replaceCurrentSchedule(
    habitId: string,
    weekdays: readonly Weekday[],
  ): Promise<void>;
  startNewSchedule(
    habitId: string,
    weekdays: readonly Weekday[],
    effectiveFrom: IsoDate,
  ): Promise<void>;
  closeActivePeriod(habitId: string, archivedOn: IsoDate): Promise<void>;
  openActivePeriod(habitId: string, startedOn: IsoDate): Promise<void>;
  saveOrder(userId: string, orderedHabitIds: readonly string[]): Promise<void>;
  delete(userId: string, habitId: string): Promise<void>;
}
