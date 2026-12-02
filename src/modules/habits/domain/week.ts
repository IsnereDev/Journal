import type { IsoDate } from "@/shared/domain/local-date";
import { type Completion, dayCompletion } from "./completion";
import { appliesOn, type Habit, isArchived, isCompletedOn } from "./habit";

export type CellState =
  | "done"
  | "pending"
  | "missed"
  | "future"
  | "not_applicable";

export type HabitWeekCell = {
  readonly date: IsoDate;
  readonly state: CellState;
};

export type HabitWeekRow = {
  readonly id: string;
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
  readonly cells: readonly HabitWeekCell[];
};

export type HabitWeekDay = {
  readonly date: IsoDate;
  readonly isToday: boolean;
  readonly isFuture: boolean;
  readonly completion: Completion;
};

export type HabitWeek = {
  readonly days: readonly HabitWeekDay[];
  readonly habits: readonly HabitWeekRow[];
};

export function cellState(
  habit: Habit,
  date: IsoDate,
  today: IsoDate,
): CellState {
  if (!appliesOn(habit, date)) {
    return "not_applicable";
  }
  if (date > today) {
    return "future";
  }
  if (isCompletedOn(habit, date)) {
    return "done";
  }
  return date === today ? "pending" : "missed";
}

function isVisibleIn(
  habit: Habit,
  dates: readonly IsoDate[],
  today: IsoDate,
): boolean {
  const lastDate = dates.at(-1);
  const weekIsOver = lastDate !== undefined && lastDate < today;
  if (!weekIsOver && isArchived(habit)) {
    return false;
  }
  return dates.some((date) => appliesOn(habit, date));
}

export function buildHabitWeek(
  habits: readonly Habit[],
  dates: readonly IsoDate[],
  today: IsoDate,
): HabitWeek {
  const visible = habits
    .filter((habit) => isVisibleIn(habit, dates, today))
    .toSorted((a, b) => a.position - b.position);

  return {
    days: dates.map((date) => ({
      date,
      isToday: date === today,
      isFuture: date > today,
      completion: dayCompletion(visible, date),
    })),
    habits: visible.map((habit) => ({
      id: habit.id,
      name: habit.name,
      icon: habit.icon,
      color: habit.color,
      cells: dates.map((date) => ({
        date,
        state: cellState(habit, date, today),
      })),
    })),
  };
}
