import {
  and,
  asc,
  between,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  or,
  sql,
} from "drizzle-orm";
import type { Executor } from "@/shared/db/client";
import type { IsoDate } from "@/shared/domain/local-date";
import type {
  ActivityPatch,
  CalendarRepository,
  SeriesPatch,
} from "../application/ports";
import type { Activity, Series, Subtask } from "../domain/activity";
import { type ActivityIcon, isActivityIcon } from "../domain/activity-style";
import type { WorkColumn } from "../domain/work-column";
import {
  activity,
  activityColumn,
  activitySeries,
  activitySeriesSubtask,
  activitySubtask,
} from "./schema";

type ActivityRow = typeof activity.$inferSelect;
type SeriesRow = typeof activitySeries.$inferSelect;
type ColumnRow = typeof activityColumn.$inferSelect;

function toColumn(row: ColumnRow): WorkColumn {
  return { id: row.id, name: row.name, position: row.position };
}

const TIME_LENGTH = 5;

function shortTime(time: string | null): string | null {
  return time ? time.slice(0, TIME_LENGTH) : null;
}

function knownIcon(icon: string | null): ActivityIcon | null {
  return icon !== null && isActivityIcon(icon) ? icon : null;
}

function toActivity(row: ActivityRow, subtasks: readonly Subtask[]): Activity {
  return {
    id: row.id,
    calendar: row.calendar,
    title: row.title,
    icon: knownIcon(row.icon),
    color: row.color,
    notes: row.notes,
    importance: row.importance,
    startTime: shortTime(row.startTime),
    endTime: shortTime(row.endTime),
    scheduledDate: row.scheduledDate as IsoDate | null,
    position: row.position,
    completed: row.completedAt !== null,
    seriesId: row.seriesId,
    occurrenceDate: row.occurrenceDate as IsoDate | null,
    cancelled: row.cancelled,
    columnId: row.columnId,
    createdAt: row.createdAt.toISOString(),
    subtasks,
  };
}

function toSeries(row: SeriesRow, subtaskTitles: readonly string[]): Series {
  return {
    id: row.id,
    calendar: row.calendar,
    title: row.title,
    icon: knownIcon(row.icon),
    color: row.color,
    notes: row.notes,
    importance: row.importance,
    startTime: shortTime(row.startTime),
    endTime: shortTime(row.endTime),
    rrule: row.rrule,
    startsOn: row.startsOn as IsoDate,
    endsOn: row.endsOn as IsoDate | null,
    createdAt: row.createdAt.toISOString(),
    subtaskTitles,
  };
}

function activityColumns(patch: ActivityPatch) {
  const { completed, ...columns } = patch;
  if (completed === undefined) {
    return columns;
  }
  return { ...columns, completedAt: completed ? new Date() : null };
}

export function createDrizzleCalendarRepository(
  db: Executor,
): CalendarRepository {
  async function withSubtasks(
    rows: readonly ActivityRow[],
  ): Promise<Activity[]> {
    const ids = rows.map((row) => row.id);
    if (ids.length === 0) {
      return [];
    }
    const subtaskRows = await db
      .select()
      .from(activitySubtask)
      .where(inArray(activitySubtask.activityId, ids))
      .orderBy(asc(activitySubtask.position));

    const byActivity = new Map<string, Subtask[]>();
    for (const row of subtaskRows) {
      const list = byActivity.get(row.activityId) ?? [];
      list.push({
        title: row.title,
        position: row.position,
        completed: row.completedAt !== null,
      });
      byActivity.set(row.activityId, list);
    }
    return rows.map((row) => toActivity(row, byActivity.get(row.id) ?? []));
  }

  async function withSubtaskTitles(
    rows: readonly SeriesRow[],
  ): Promise<Series[]> {
    const ids = rows.map((row) => row.id);
    if (ids.length === 0) {
      return [];
    }
    const subtaskRows = await db
      .select()
      .from(activitySeriesSubtask)
      .where(inArray(activitySeriesSubtask.seriesId, ids))
      .orderBy(asc(activitySeriesSubtask.position));

    const bySeries = new Map<string, string[]>();
    for (const row of subtaskRows) {
      const list = bySeries.get(row.seriesId) ?? [];
      list.push(row.title);
      bySeries.set(row.seriesId, list);
    }
    return rows.map((row) => toSeries(row, bySeries.get(row.id) ?? []));
  }

  const ownedActivity = (userId: string, activityId: string) =>
    and(eq(activity.id, activityId), eq(activity.userId, userId));

  const ownedColumn = (userId: string, columnId: string) =>
    and(eq(activityColumn.id, columnId), eq(activityColumn.userId, userId));

  const ownedSeries = (userId: string, seriesId: string) =>
    and(eq(activitySeries.id, seriesId), eq(activitySeries.userId, userId));

  async function ownsActivity(
    userId: string,
    activityId: string,
  ): Promise<boolean> {
    const [found] = await db
      .select({ id: activity.id })
      .from(activity)
      .where(ownedActivity(userId, activityId));
    return found !== undefined;
  }

  return {
    inTransaction(work) {
      return db.transaction((transaction) =>
        work(createDrizzleCalendarRepository(transaction)),
      );
    },

    async listActivities(userId, calendar, range) {
      const rows = await db
        .select()
        .from(activity)
        .where(
          and(
            eq(activity.userId, userId),
            eq(activity.calendar, calendar),
            or(
              between(activity.scheduledDate, range.from, range.to),
              between(activity.occurrenceDate, range.from, range.to),
            ),
          ),
        );
      return withSubtasks(rows);
    },

    async listOverdue(userId, calendar, before) {
      const rows = await db
        .select()
        .from(activity)
        .where(
          and(
            eq(activity.userId, userId),
            eq(activity.calendar, calendar),
            lt(activity.scheduledDate, before),
            isNull(activity.completedAt),
            isNull(activity.seriesId),
          ),
        );
      return withSubtasks(rows);
    },

    async listUndated(userId, calendar) {
      const rows = await db
        .select()
        .from(activity)
        .where(
          and(
            eq(activity.userId, userId),
            eq(activity.calendar, calendar),
            isNull(activity.scheduledDate),
            isNull(activity.completedAt),
          ),
        );
      return withSubtasks(rows);
    },

    async listSeries(userId, calendar, range) {
      const rows = await db
        .select()
        .from(activitySeries)
        .where(
          and(
            eq(activitySeries.userId, userId),
            eq(activitySeries.calendar, calendar),
            lte(activitySeries.startsOn, range.to),
            or(
              isNull(activitySeries.endsOn),
              gte(activitySeries.endsOn, range.from),
            ),
          ),
        );
      return withSubtaskTitles(rows);
    },

    async findActivity(userId, activityId) {
      const rows = await db
        .select()
        .from(activity)
        .where(ownedActivity(userId, activityId));
      const [found] = await withSubtasks(rows);
      return found ?? null;
    },

    async findOccurrence(userId, seriesId, date) {
      const rows = await db
        .select()
        .from(activity)
        .where(
          and(
            eq(activity.userId, userId),
            eq(activity.seriesId, seriesId),
            eq(activity.occurrenceDate, date),
          ),
        );
      const [found] = await withSubtasks(rows);
      return found ?? null;
    },

    async findSeries(userId, seriesId) {
      const rows = await db
        .select()
        .from(activitySeries)
        .where(ownedSeries(userId, seriesId));
      const [found] = await withSubtaskTitles(rows);
      return found ?? null;
    },

    async insertActivity(userId, newActivity) {
      const { subtaskTitles, ...columns } = newActivity;
      return db.transaction(async (tx) => {
        const [created] = await tx
          .insert(activity)
          .values({ userId, ...columns })
          .onConflictDoNothing()
          .returning({ id: activity.id });

        if (!created) {
          const [existing] = await tx
            .select({ id: activity.id })
            .from(activity)
            .where(
              and(
                eq(activity.userId, userId),
                eq(activity.seriesId, columns.seriesId ?? ""),
                eq(activity.occurrenceDate, columns.occurrenceDate ?? ""),
              ),
            );
          if (!existing) {
            throw new Error("No se pudo crear la actividad");
          }
          return existing.id;
        }

        if (subtaskTitles.length > 0) {
          await tx.insert(activitySubtask).values(
            subtaskTitles.map((title, position) => ({
              activityId: created.id,
              title,
              position,
            })),
          );
        }
        return created.id;
      });
    },

    async updateActivity(userId, activityId, patch) {
      await db
        .update(activity)
        .set(activityColumns(patch))
        .where(ownedActivity(userId, activityId));
    },

    async deleteActivity(userId, activityId) {
      await db.delete(activity).where(ownedActivity(userId, activityId));
    },

    async insertSeries(userId, newSeries) {
      const { subtaskTitles, ...columns } = newSeries;
      return db.transaction(async (tx) => {
        const [created] = await tx
          .insert(activitySeries)
          .values({ userId, ...columns })
          .returning({ id: activitySeries.id });
        if (!created) {
          throw new Error("No se pudo crear la serie");
        }
        if (subtaskTitles.length > 0) {
          await tx.insert(activitySeriesSubtask).values(
            subtaskTitles.map((title, position) => ({
              seriesId: created.id,
              title,
              position,
            })),
          );
        }
        return created.id;
      });
    },

    async updateSeries(userId, seriesId, patch: SeriesPatch) {
      await db
        .update(activitySeries)
        .set(patch)
        .where(ownedSeries(userId, seriesId));
    },

    async replaceSeriesSubtasks(userId, seriesId, titles) {
      await db.transaction(async (tx) => {
        const [owned] = await tx
          .select({ id: activitySeries.id })
          .from(activitySeries)
          .where(ownedSeries(userId, seriesId));
        if (!owned) {
          return;
        }
        await tx
          .delete(activitySeriesSubtask)
          .where(eq(activitySeriesSubtask.seriesId, seriesId));
        if (titles.length > 0) {
          await tx
            .insert(activitySeriesSubtask)
            .values(
              titles.map((title, position) => ({ seriesId, title, position })),
            );
        }
      });
    },

    async deleteSeries(userId, seriesId) {
      await db.delete(activitySeries).where(ownedSeries(userId, seriesId));
    },

    async deleteSeriesWithAllSegments(userId, seriesId) {
      await db.execute(sql`
        with recursive earlier as (
          select id, previous_series_id from activity_series
          where id = ${seriesId} and user_id = ${userId}
          union all
          select parent.id, parent.previous_series_id
          from activity_series parent
          join earlier on parent.id = earlier.previous_series_id
          where parent.user_id = ${userId}
        ),
        later as (
          select id from activity_series
          where id = ${seriesId} and user_id = ${userId}
          union all
          select child.id
          from activity_series child
          join later on child.previous_series_id = later.id
          where child.user_id = ${userId}
        )
        delete from activity_series
        where user_id = ${userId}
          and id in (select id from earlier union select id from later)
      `);
    },

    async deleteLaterSegments(userId, seriesId) {
      await db.execute(sql`
        with recursive later as (
          select id from activity_series
          where previous_series_id = ${seriesId} and user_id = ${userId}
          union all
          select child.id
          from activity_series child
          join later on child.previous_series_id = later.id
          where child.user_id = ${userId}
        )
        delete from activity_series
        where user_id = ${userId} and id in (select id from later)
      `);
    },

    async detachCompletedOccurrences(userId, seriesId, from) {
      await db
        .update(activity)
        .set({ seriesId: null, occurrenceDate: null })
        .where(
          and(
            eq(activity.userId, userId),
            eq(activity.seriesId, seriesId),
            gte(activity.occurrenceDate, from),
            isNotNull(activity.completedAt),
          ),
        );
    },

    async deleteOccurrencesFrom(userId, seriesId, from) {
      await db
        .delete(activity)
        .where(
          and(
            eq(activity.userId, userId),
            eq(activity.seriesId, seriesId),
            gte(activity.occurrenceDate, from),
          ),
        );
    },

    async moveOccurrencesToSeries(userId, fromSeriesId, toSeriesId, from) {
      await db
        .update(activity)
        .set({ seriesId: toSeriesId })
        .where(
          and(
            eq(activity.userId, userId),
            eq(activity.seriesId, fromSeriesId),
            gte(activity.occurrenceDate, from),
          ),
        );
    },

    async updatePendingOccurrences(userId, seriesId, from, content) {
      await db
        .update(activity)
        .set(content)
        .where(
          and(
            eq(activity.userId, userId),
            eq(activity.seriesId, seriesId),
            gte(activity.occurrenceDate, from),
            isNull(activity.completedAt),
          ),
        );
    },

    async savePositions(userId, positions) {
      await db.transaction(async (tx) => {
        for (const { activityId, position } of positions) {
          await tx
            .update(activity)
            .set({ position })
            .where(ownedActivity(userId, activityId));
        }
      });
    },

    async addSubtask(userId, activityId, title) {
      if (!(await ownsActivity(userId, activityId))) {
        return;
      }
      await db.insert(activitySubtask).values({
        activityId,
        title,
        position: sql`(select coalesce(max(${activitySubtask.position}), -1) + 1 from ${activitySubtask} where ${activitySubtask.activityId} = ${activityId})`,
      });
    },

    async setSubtaskCompleted(userId, activityId, position, completed) {
      if (!(await ownsActivity(userId, activityId))) {
        return;
      }
      await db
        .update(activitySubtask)
        .set({ completedAt: completed ? new Date() : null })
        .where(
          and(
            eq(activitySubtask.activityId, activityId),
            eq(activitySubtask.position, position),
          ),
        );
    },

    async deleteSubtask(userId, activityId, position) {
      if (!(await ownsActivity(userId, activityId))) {
        return;
      }
      await db
        .delete(activitySubtask)
        .where(
          and(
            eq(activitySubtask.activityId, activityId),
            eq(activitySubtask.position, position),
          ),
        );
    },

    async listColumns(userId, calendar) {
      const rows = await db
        .select()
        .from(activityColumn)
        .where(
          and(
            eq(activityColumn.userId, userId),
            eq(activityColumn.calendar, calendar),
          ),
        )
        .orderBy(asc(activityColumn.position), asc(activityColumn.createdAt));
      return rows.map(toColumn);
    },

    async lockColumns(userId, calendar) {
      await db.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`activity_column:${userId}:${calendar}`}, 0))`,
      );
    },

    async findColumn(userId, calendar, columnId) {
      const [row] = await db
        .select()
        .from(activityColumn)
        .where(
          and(
            ownedColumn(userId, columnId),
            eq(activityColumn.calendar, calendar),
          ),
        );
      return row ? toColumn(row) : null;
    },

    async insertColumn(userId, calendar, name, position) {
      const [created] = await db
        .insert(activityColumn)
        .values({ userId, calendar, name, position })
        .returning({ id: activityColumn.id });
      if (!created) {
        throw new Error("No se pudo crear la columna");
      }
      return created.id;
    },

    async renameColumn(userId, columnId, name) {
      await db
        .update(activityColumn)
        .set({ name })
        .where(ownedColumn(userId, columnId));
    },

    async deleteColumn(userId, columnId) {
      await db.delete(activityColumn).where(ownedColumn(userId, columnId));
    },

    async saveColumnPositions(userId, orderedColumnIds) {
      await db.transaction(async (tx) => {
        for (const [position, columnId] of orderedColumnIds.entries()) {
          await tx
            .update(activityColumn)
            .set({ position })
            .where(ownedColumn(userId, columnId));
        }
      });
    },
  };
}
