import {
  addMonths,
  endOfMonth,
  type IsoDate,
  type IsoMonth,
  isoDate,
  laterOf,
  startOfMonth,
  weekOf,
} from "@/shared/domain/local-date";
import { err, ok, type Result } from "@/shared/domain/result";
import { currentSchedule, type Habit, isArchived } from "../domain/habit";
import {
  type MonthlyReport,
  monthlyReport,
  type ReportThresholds,
  type YearlyReport,
  yearlyReport,
} from "../domain/report";
import {
  checkCanMark,
  normalizeName,
  normalizeWeekdays,
  planScheduleChange,
} from "../domain/rules";
import { buildHabitWeek, type HabitWeek } from "../domain/week";
import type { EntrySource, HabitRepository } from "./ports";

export type HabitError =
  | "not_found"
  | "invalid_name"
  | "invalid_weekdays"
  | "future_date"
  | "not_applicable"
  | "already_archived"
  | "not_archived";

export type HabitInput = {
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
  readonly weekdays: readonly number[];
};

export type HabitSummary = {
  readonly id: string;
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
  readonly weekdays: readonly number[];
  readonly archived: boolean;
};

function summarize(habit: Habit): HabitSummary {
  return {
    id: habit.id,
    name: habit.name,
    icon: habit.icon,
    color: habit.color,
    weekdays: currentSchedule(habit)?.weekdays ?? [],
    archived: isArchived(habit),
  };
}

function buildUseCases(habits: HabitRepository) {
  async function getWeek(
    userId: string,
    anyDayOfWeek: IsoDate,
    today: IsoDate,
  ): Promise<HabitWeek> {
    const dates = weekOf(anyDayOfWeek);
    const from = dates[0] ?? anyDayOfWeek;
    const to = dates.at(-1) ?? anyDayOfWeek;
    const withEntries = await habits.listWithEntries(userId, { from, to });
    return buildHabitWeek(withEntries, dates, today);
  }

  async function listHabits(userId: string, today: IsoDate) {
    const all = await habits.listWithEntries(userId, {
      from: today,
      to: today,
    });
    return all
      .toSorted((a, b) => a.position - b.position)
      .map((habit) => summarize(habit));
  }

  async function habitExists(userId: string, habitId: string) {
    return (await habits.findById(userId, habitId)) !== null;
  }

  async function getMonthlyReport(
    userId: string,
    month: IsoMonth,
    today: IsoDate,
    thresholds: ReportThresholds,
  ): Promise<MonthlyReport> {
    const withEntries = await habits.listWithEntries(userId, {
      from: startOfMonth(addMonths(month, -1)),
      to: endOfMonth(month),
    });
    return monthlyReport({ habits: withEntries, month, today, thresholds });
  }

  async function getYearlyReport(
    userId: string,
    year: number,
    today: IsoDate,
  ): Promise<YearlyReport> {
    const withEntries = await habits.listWithEntries(userId, {
      from: isoDate(`${year}-01-01`),
      to: isoDate(`${year}-12-31`),
    });
    return yearlyReport({ habits: withEntries, year, today });
  }

  async function createHabit(
    userId: string,
    input: HabitInput,
    today: IsoDate,
  ): Promise<Result<string, HabitError>> {
    const name = normalizeName(input.name);
    if (!name.ok) {
      return name;
    }
    const weekdays = normalizeWeekdays(input.weekdays);
    if (!weekdays.ok) {
      return weekdays;
    }
    const id = await habits.create(userId, {
      name: name.value,
      icon: input.icon,
      color: input.color,
      weekdays: weekdays.value,
      startedOn: today,
    });
    return ok(id);
  }

  async function updateHabit(
    userId: string,
    habitId: string,
    input: HabitInput,
    today: IsoDate,
  ): Promise<Result<void, HabitError>> {
    const name = normalizeName(input.name);
    if (!name.ok) {
      return name;
    }
    const weekdays = normalizeWeekdays(input.weekdays);
    if (!weekdays.ok) {
      return weekdays;
    }
    const habit = await habits.findById(userId, habitId);
    if (!habit) {
      return err("not_found");
    }

    await habits.updateDetails(userId, habitId, {
      name: name.value,
      icon: input.icon,
      color: input.color,
    });

    const change = planScheduleChange(
      currentSchedule(habit),
      weekdays.value,
      today,
    );
    if (change === "replace_current") {
      await habits.replaceCurrentSchedule(habitId, weekdays.value);
    }
    if (change === "start_new") {
      await habits.startNewSchedule(habitId, weekdays.value, today);
    }
    return ok();
  }

  async function setCompletion(
    userId: string,
    input: {
      habitId: string;
      date: IsoDate;
      completed: boolean;
      source?: EntrySource;
    },
    today: IsoDate,
  ): Promise<Result<void, HabitError>> {
    const habit = await habits.findById(userId, input.habitId);
    if (!habit) {
      return err("not_found");
    }
    const allowed = checkCanMark(habit, input.date, today);
    if (!allowed.ok) {
      return allowed;
    }
    if (input.completed) {
      await habits.markCompleted(
        input.habitId,
        input.date,
        input.source ?? "manual",
      );
    } else {
      await habits.unmarkCompleted(input.habitId, input.date);
    }
    return ok();
  }

  async function archiveHabit(
    userId: string,
    habitId: string,
    today: IsoDate,
  ): Promise<Result<void, HabitError>> {
    const habit = await habits.findById(userId, habitId);
    if (!habit) {
      return err("not_found");
    }
    const openPeriod = habit.periods.find(
      (period) => period.archivedOn === null,
    );
    if (!openPeriod) {
      return err("already_archived");
    }
    await habits.closeActivePeriod(
      habitId,
      laterOf(today, openPeriod.startedOn),
    );
    return ok();
  }

  async function reactivateHabit(
    userId: string,
    habitId: string,
    today: IsoDate,
  ): Promise<Result<void, HabitError>> {
    const habit = await habits.findById(userId, habitId);
    if (!habit) {
      return err("not_found");
    }
    if (!isArchived(habit)) {
      return err("not_archived");
    }
    const lastArchivedOn = habit.periods
      .map((period) => period.archivedOn ?? today)
      .reduce(laterOf, today);
    await habits.openActivePeriod(habitId, lastArchivedOn);
    return ok();
  }

  async function reorderHabits(
    userId: string,
    orderedHabitIds: readonly string[],
  ): Promise<void> {
    await habits.saveOrder(userId, orderedHabitIds);
  }

  async function deleteHabit(userId: string, habitId: string): Promise<void> {
    await habits.delete(userId, habitId);
  }

  return {
    getWeek,
    listHabits,
    habitExists,
    getMonthlyReport,
    getYearlyReport,
    createHabit,
    updateHabit,
    setCompletion,
    archiveHabit,
    reactivateHabit,
    reorderHabits,
    deleteHabit,
  };
}

type UseCases = ReturnType<typeof buildUseCases>;

export function createHabitUseCases(habits: HabitRepository) {
  const useCases = buildUseCases(habits);

  function atomic<Arguments extends unknown[], Outcome>(
    select: (scoped: UseCases) => (...input: Arguments) => Promise<Outcome>,
  ) {
    return (...input: Arguments): Promise<Outcome> =>
      habits.inTransaction((transaction) =>
        select(buildUseCases(transaction))(...input),
      );
  }

  return {
    getWeek: useCases.getWeek,
    listHabits: useCases.listHabits,
    habitExists: useCases.habitExists,
    getMonthlyReport: useCases.getMonthlyReport,
    getYearlyReport: useCases.getYearlyReport,
    createHabit: useCases.createHabit,
    updateHabit: atomic((scoped) => scoped.updateHabit),
    setCompletion: atomic((scoped) => scoped.setCompletion),
    archiveHabit: atomic((scoped) => scoped.archiveHabit),
    reactivateHabit: atomic((scoped) => scoped.reactivateHabit),
    reorderHabits: useCases.reorderHabits,
    deleteHabit: useCases.deleteHabit,
  };
}

export type HabitUseCases = ReturnType<typeof createHabitUseCases>;
