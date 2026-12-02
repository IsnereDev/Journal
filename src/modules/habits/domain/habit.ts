import {
  type IsoDate,
  type Weekday,
  weekdayOf,
} from "@/shared/domain/local-date";

export type ActivePeriod = {
  readonly startedOn: IsoDate;
  readonly archivedOn: IsoDate | null;
};

export type Schedule = {
  readonly weekdays: readonly Weekday[];
  readonly effectiveFrom: IsoDate;
  readonly replacedOn: IsoDate | null;
};

export type Habit = {
  readonly id: string;
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
  readonly position: number;
  readonly periods: readonly ActivePeriod[];
  readonly schedules: readonly Schedule[];
  readonly completedDates: ReadonlySet<IsoDate>;
};

export function isActiveOn(habit: Habit, date: IsoDate): boolean {
  return habit.periods.some(
    (period) =>
      period.startedOn <= date &&
      (period.archivedOn === null || date < period.archivedOn),
  );
}

export function scheduleOn(habit: Habit, date: IsoDate): Schedule | undefined {
  return habit.schedules.find(
    (schedule) =>
      schedule.effectiveFrom <= date &&
      (schedule.replacedOn === null || date < schedule.replacedOn),
  );
}

export function appliesOn(habit: Habit, date: IsoDate): boolean {
  if (!isActiveOn(habit, date)) {
    return false;
  }
  const schedule = scheduleOn(habit, date);
  return schedule?.weekdays.includes(weekdayOf(date)) ?? false;
}

export function isCompletedOn(habit: Habit, date: IsoDate): boolean {
  return habit.completedDates.has(date);
}

export function isArchived(habit: Habit): boolean {
  return habit.periods.every((period) => period.archivedOn !== null);
}

export function currentSchedule(habit: Habit): Schedule | undefined {
  return habit.schedules.find((schedule) => schedule.replacedOn === null);
}
