import {
  ALL_WEEKDAYS,
  type IsoDate,
  isoDate,
  type Weekday,
} from "@/shared/domain/local-date";
import type { ActivePeriod, Habit, Schedule } from "./habit";

type HabitOverrides = {
  id?: string;
  name?: string;
  position?: number;
  startedOn?: string;
  periods?: Array<{ startedOn: string; archivedOn?: string | null }>;
  weekdays?: readonly Weekday[];
  schedules?: Array<{
    weekdays: readonly Weekday[];
    effectiveFrom: string;
    replacedOn?: string | null;
  }>;
  completed?: string[];
};

const DEFAULT_START = "2026-01-01";

export function aHabit(overrides: HabitOverrides = {}): Habit {
  const startedOn = overrides.startedOn ?? DEFAULT_START;

  const periods: ActivePeriod[] = (
    overrides.periods ?? [{ startedOn, archivedOn: null }]
  ).map((period) => ({
    startedOn: isoDate(period.startedOn),
    archivedOn: period.archivedOn ? isoDate(period.archivedOn) : null,
  }));

  const schedules: Schedule[] = (
    overrides.schedules ?? [
      {
        weekdays: overrides.weekdays ?? ALL_WEEKDAYS,
        effectiveFrom: startedOn,
        replacedOn: null,
      },
    ]
  ).map((schedule) => ({
    weekdays: schedule.weekdays,
    effectiveFrom: isoDate(schedule.effectiveFrom),
    replacedOn: schedule.replacedOn ? isoDate(schedule.replacedOn) : null,
  }));

  return {
    id: overrides.id ?? "habit-1",
    name: overrides.name ?? "Vitamina",
    icon: null,
    color: null,
    position: overrides.position ?? 0,
    periods,
    schedules,
    completedDates: new Set<IsoDate>((overrides.completed ?? []).map(isoDate)),
  };
}
