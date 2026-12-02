import {
  ALL_WEEKDAYS,
  addMonths,
  datesBetween,
  endOfMonth,
  type IsoDate,
  type IsoMonth,
  startOfMonth,
  type Weekday,
  weekdayOf,
} from "@/shared/domain/local-date";
import {
  type Completion,
  completionOf,
  countsOn,
  habitCompletion,
  longestStreak,
} from "./completion";
import { type Habit, isCompletedOn } from "./habit";

export type ReportThresholds = {
  readonly green: number;
  readonly yellow: number;
};

export type HabitStatus = "good" | "regular" | "attention";

export type HabitReportRow = {
  readonly id: string;
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
  readonly completion: Completion;
  readonly previous: Completion;
  readonly delta: number | null;
  readonly status: HabitStatus;
  readonly bestStreak: number;
};

export type DayReport = {
  readonly date: IsoDate;
  readonly completion: Completion;
};

export type WeekdayReport = {
  readonly weekday: Weekday;
  readonly completion: Completion;
};

export type MonthlyReport = {
  readonly month: IsoMonth;
  readonly overall: Completion;
  readonly habits: readonly HabitReportRow[];
  readonly days: readonly DayReport[];
  readonly weekdays: readonly WeekdayReport[];
  readonly bestWeekday: Weekday | null;
  readonly worstWeekday: Weekday | null;
};

export type YearlyHabitRow = {
  readonly id: string;
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
  readonly months: readonly Completion[];
};

export type YearlyReport = {
  readonly year: number;
  readonly habits: readonly YearlyHabitRow[];
  readonly months: readonly Completion[];
};

const MONTHS_IN_YEAR = 12;

export function statusOf(
  percent: number,
  thresholds: ReportThresholds,
): HabitStatus {
  if (percent >= thresholds.green) {
    return "good";
  }
  return percent >= thresholds.yellow ? "regular" : "attention";
}

function aggregate(
  habits: readonly Habit[],
  dates: readonly IsoDate[],
  today: IsoDate,
): Completion {
  let done = 0;
  let applicable = 0;
  for (const habit of habits) {
    for (const date of dates) {
      if (countsOn(habit, date, today)) {
        applicable += 1;
        done += isCompletedOn(habit, date) ? 1 : 0;
      }
    }
  }
  return completionOf(done, applicable);
}

function deltaBetween(
  current: Completion,
  previous: Completion,
): number | null {
  if (current.percent === null || previous.percent === null) {
    return null;
  }
  return current.percent - previous.percent;
}

function byPercentDescending(a: HabitReportRow, b: HabitReportRow): number {
  const difference = (b.completion.percent ?? 0) - (a.completion.percent ?? 0);
  return difference !== 0 ? difference : a.name.localeCompare(b.name);
}

function extremeWeekday(
  weekdays: readonly WeekdayReport[],
  pick: (candidate: number, best: number) => boolean,
): Weekday | null {
  let chosen: WeekdayReport | null = null;
  for (const report of weekdays) {
    const percent = report.completion.percent;
    if (percent === null) {
      continue;
    }
    if (chosen === null || pick(percent, chosen.completion.percent ?? 0)) {
      chosen = report;
    }
  }
  return chosen?.weekday ?? null;
}

export function monthlyReport(input: {
  habits: readonly Habit[];
  month: IsoMonth;
  today: IsoDate;
  thresholds: ReportThresholds;
}): MonthlyReport {
  const { habits, month, today, thresholds } = input;
  const from = startOfMonth(month);
  const to = endOfMonth(month);
  const previousMonth = addMonths(month, -1);
  const previousFrom = startOfMonth(previousMonth);
  const previousTo = endOfMonth(previousMonth);
  const dates = datesBetween(from, to);

  const rows = habits
    .map((habit) => ({
      habit,
      completion: habitCompletion(habit, from, to, today),
    }))
    .filter(({ completion }) => completion.percent !== null)
    .map(({ habit, completion }): HabitReportRow => {
      const previous = habitCompletion(habit, previousFrom, previousTo, today);
      return {
        id: habit.id,
        name: habit.name,
        icon: habit.icon,
        color: habit.color,
        completion,
        previous,
        delta: deltaBetween(completion, previous),
        status: statusOf(completion.percent ?? 0, thresholds),
        bestStreak: longestStreak(habit, from, to, today),
      };
    })
    .toSorted(byPercentDescending);

  const weekdays = ALL_WEEKDAYS.map((weekday) => ({
    weekday,
    completion: aggregate(
      habits,
      dates.filter((date) => weekdayOf(date) === weekday),
      today,
    ),
  }));

  return {
    month,
    overall: aggregate(habits, dates, today),
    habits: rows,
    days: dates
      .filter((date) => date <= today)
      .map((date) => ({ date, completion: aggregate(habits, [date], today) })),
    weekdays,
    bestWeekday: extremeWeekday(
      weekdays,
      (candidate, best) => candidate > best,
    ),
    worstWeekday: extremeWeekday(
      weekdays,
      (candidate, best) => candidate < best,
    ),
  };
}

export function yearlyReport(input: {
  habits: readonly Habit[];
  year: number;
  today: IsoDate;
}): YearlyReport {
  const { habits, year, today } = input;
  const months = Array.from(
    { length: MONTHS_IN_YEAR },
    (_, index) => `${year}-${String(index + 1).padStart(2, "0")}`,
  );

  const rows = habits
    .map((habit) => ({
      id: habit.id,
      name: habit.name,
      icon: habit.icon,
      color: habit.color,
      position: habit.position,
      months: months.map((month) =>
        habitCompletion(habit, startOfMonth(month), endOfMonth(month), today),
      ),
    }))
    .filter((row) => row.months.some((month) => month.percent !== null))
    .toSorted((a, b) => a.position - b.position)
    .map(({ position: _position, ...row }) => row);

  return {
    year,
    habits: rows,
    months: months.map((month) =>
      aggregate(
        habits,
        datesBetween(startOfMonth(month), endOfMonth(month)),
        today,
      ),
    ),
  };
}
