import { and, asc, between, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Executor } from "@/shared/db/client";
import type { IsoDate, Weekday } from "@/shared/domain/local-date";
import type {
  DateRange,
  EntrySource,
  HabitDetails,
  HabitRepository,
  NewHabit,
} from "../application/ports";
import type { ActivePeriod, Habit, Schedule } from "../domain/habit";
import { habit, habitActivePeriod, habitEntry, habitSchedule } from "./schema";

type HabitRow = typeof habit.$inferSelect;

function groupBy<Row, Value>(
  rows: readonly Row[],
  keyOf: (row: Row) => string,
  toValue: (row: Row) => Value,
): Map<string, Value[]> {
  const groups = new Map<string, Value[]>();
  for (const row of rows) {
    const group = groups.get(keyOf(row)) ?? [];
    group.push(toValue(row));
    groups.set(keyOf(row), group);
  }
  return groups;
}

export function createDrizzleHabitRepository(db: Executor): HabitRepository {
  async function assemble(
    rows: readonly HabitRow[],
    range: DateRange | null,
  ): Promise<Habit[]> {
    const ids = rows.map((row) => row.id);
    if (ids.length === 0) {
      return [];
    }

    const [periods, schedules, entries] = await Promise.all([
      db
        .select()
        .from(habitActivePeriod)
        .where(inArray(habitActivePeriod.habitId, ids))
        .orderBy(asc(habitActivePeriod.startedOn)),
      db
        .select()
        .from(habitSchedule)
        .where(inArray(habitSchedule.habitId, ids))
        .orderBy(asc(habitSchedule.effectiveFrom)),
      range
        ? db
            .select()
            .from(habitEntry)
            .where(
              and(
                inArray(habitEntry.habitId, ids),
                between(habitEntry.entryDate, range.from, range.to),
              ),
            )
        : Promise.resolve([]),
    ]);

    const periodsByHabit = groupBy(
      periods,
      (row) => row.habitId,
      (row): ActivePeriod => ({
        startedOn: row.startedOn as IsoDate,
        archivedOn: row.archivedOn as IsoDate | null,
      }),
    );
    const schedulesByHabit = groupBy(
      schedules,
      (row) => row.habitId,
      (row): Schedule => ({
        weekdays: row.weekdays as Weekday[],
        effectiveFrom: row.effectiveFrom as IsoDate,
        replacedOn: row.replacedOn as IsoDate | null,
      }),
    );
    const entriesByHabit = groupBy(
      entries,
      (row) => row.habitId,
      (row) => row.entryDate as IsoDate,
    );

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      icon: row.icon,
      color: row.color,
      position: row.position,
      periods: periodsByHabit.get(row.id) ?? [],
      schedules: schedulesByHabit.get(row.id) ?? [],
      completedDates: new Set(entriesByHabit.get(row.id) ?? []),
    }));
  }

  return {
    inTransaction(work) {
      return db.transaction((transaction) =>
        work(createDrizzleHabitRepository(transaction)),
      );
    },

    async listWithEntries(userId, range) {
      const rows = await db
        .select()
        .from(habit)
        .where(eq(habit.userId, userId))
        .orderBy(asc(habit.position), asc(habit.createdAt));
      return assemble(rows, range);
    },

    async findById(userId, habitId) {
      const rows = await db
        .select()
        .from(habit)
        .where(and(eq(habit.id, habitId), eq(habit.userId, userId)));
      const [found] = await assemble(rows, null);
      return found ?? null;
    },

    async create(userId, newHabit: NewHabit) {
      return db.transaction(async (tx) => {
        const [last] = await tx
          .select({ value: sql<number>`coalesce(max(${habit.position}), -1)` })
          .from(habit)
          .where(eq(habit.userId, userId));

        const [created] = await tx
          .insert(habit)
          .values({
            userId,
            name: newHabit.name,
            icon: newHabit.icon,
            color: newHabit.color,
            position: Number(last?.value ?? -1) + 1,
          })
          .returning({ id: habit.id });
        if (!created) {
          throw new Error("No se pudo crear el hábito");
        }

        await tx.insert(habitActivePeriod).values({
          habitId: created.id,
          startedOn: newHabit.startedOn,
        });
        await tx.insert(habitSchedule).values({
          habitId: created.id,
          weekdays: [...newHabit.weekdays],
          effectiveFrom: newHabit.startedOn,
        });
        return created.id;
      });
    },

    async updateDetails(userId, habitId, details: HabitDetails) {
      await db
        .update(habit)
        .set(details)
        .where(and(eq(habit.id, habitId), eq(habit.userId, userId)));
    },

    async markCompleted(habitId, date, source: EntrySource) {
      await db
        .insert(habitEntry)
        .values({ habitId, entryDate: date, source })
        .onConflictDoNothing();
    },

    async unmarkCompleted(habitId, date) {
      await db
        .delete(habitEntry)
        .where(
          and(eq(habitEntry.habitId, habitId), eq(habitEntry.entryDate, date)),
        );
    },

    async replaceCurrentSchedule(habitId, weekdays) {
      await db
        .update(habitSchedule)
        .set({ weekdays: [...weekdays] })
        .where(
          and(
            eq(habitSchedule.habitId, habitId),
            isNull(habitSchedule.replacedOn),
          ),
        );
    },

    async startNewSchedule(habitId, weekdays, effectiveFrom) {
      await db.transaction(async (tx) => {
        await tx
          .update(habitSchedule)
          .set({ replacedOn: effectiveFrom })
          .where(
            and(
              eq(habitSchedule.habitId, habitId),
              isNull(habitSchedule.replacedOn),
            ),
          );
        await tx
          .insert(habitSchedule)
          .values({ habitId, weekdays: [...weekdays], effectiveFrom });
      });
    },

    async closeActivePeriod(habitId, archivedOn) {
      await db
        .update(habitActivePeriod)
        .set({ archivedOn })
        .where(
          and(
            eq(habitActivePeriod.habitId, habitId),
            isNull(habitActivePeriod.archivedOn),
          ),
        );
    },

    async openActivePeriod(habitId, startedOn) {
      await db.insert(habitActivePeriod).values({ habitId, startedOn });
    },

    async saveOrder(userId, orderedHabitIds) {
      await db.transaction(async (tx) => {
        for (const [position, habitId] of orderedHabitIds.entries()) {
          await tx
            .update(habit)
            .set({ position })
            .where(and(eq(habit.id, habitId), eq(habit.userId, userId)));
        }
      });
    },

    async delete(userId, habitId) {
      await db
        .delete(habit)
        .where(and(eq(habit.id, habitId), eq(habit.userId, userId)));
    },
  };
}
