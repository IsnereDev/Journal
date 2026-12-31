import type { IsoDate } from "@/shared/domain/local-date";
import {
  type Activity,
  type Importance,
  isOverdue,
  type Series,
  type Subtask,
} from "./activity";
import type { ActivityColor, ActivityIcon } from "./activity-style";
import { activityKey, occurrenceKey } from "./item-key";
import { occurrenceDates } from "./recurrence";

export type CalendarItem = {
  readonly key: string;
  readonly title: string;
  readonly icon: ActivityIcon | null;
  readonly color: ActivityColor | null;
  readonly notes: string | null;
  readonly importance: Importance | null;
  readonly date: IsoDate | null;
  readonly startTime: string | null;
  readonly endTime: string | null;
  readonly completed: boolean;
  readonly isRecurring: boolean;
  readonly seriesId: string | null;
  readonly position: number | null;
  readonly columnId: string | null;
  readonly createdAt: string;
  readonly subtasks: readonly Subtask[];
};

export type CalendarDay = {
  readonly date: IsoDate;
  readonly isToday: boolean;
  readonly items: readonly CalendarItem[];
};

export type CalendarWeek = {
  readonly days: readonly CalendarDay[];
  readonly overdue: readonly CalendarItem[];
  readonly undated: readonly CalendarItem[];
};

function itemFromActivity(activity: Activity): CalendarItem {
  return {
    key: activityKey(activity.id),
    title: activity.title,
    icon: activity.icon,
    color: activity.color,
    notes: activity.notes,
    importance: activity.importance,
    date: activity.scheduledDate,
    startTime: activity.startTime,
    endTime: activity.endTime,
    completed: activity.completed,
    isRecurring: activity.seriesId !== null,
    seriesId: activity.seriesId,
    position: activity.position,
    columnId: activity.columnId,
    createdAt: activity.createdAt,
    subtasks: activity.subtasks,
  };
}

function itemFromOccurrence(series: Series, date: IsoDate): CalendarItem {
  return {
    key: occurrenceKey(series.id, date),
    title: series.title,
    icon: series.icon,
    color: series.color,
    notes: series.notes,
    importance: series.importance,
    date,
    startTime: series.startTime,
    endTime: series.endTime,
    completed: false,
    isRecurring: true,
    seriesId: series.id,
    position: null,
    columnId: null,
    createdAt: series.createdAt,
    subtasks: series.subtaskTitles.map((title, position) => ({
      title,
      position,
      completed: false,
    })),
  };
}

function byDefaultOrder(a: CalendarItem, b: CalendarItem): number {
  if (a.startTime !== b.startTime) {
    if (a.startTime === null) {
      return 1;
    }
    if (b.startTime === null) {
      return -1;
    }
    return a.startTime.localeCompare(b.startTime);
  }
  return a.createdAt.localeCompare(b.createdAt);
}

export function byDayOrder(a: CalendarItem, b: CalendarItem): number {
  if (a.position !== null && b.position !== null) {
    return a.position - b.position;
  }
  if (a.position !== null) {
    return -1;
  }
  if (b.position !== null) {
    return 1;
  }
  return byDefaultOrder(a, b);
}

function virtualOccurrences(
  series: readonly Series[],
  activities: readonly Activity[],
  from: IsoDate,
  to: IsoDate,
): CalendarItem[] {
  const materialised = new Set(
    activities
      .filter((activity) => activity.seriesId && activity.occurrenceDate)
      .map((activity) =>
        occurrenceKey(
          activity.seriesId as string,
          activity.occurrenceDate as IsoDate,
        ),
      ),
  );

  return series.flatMap((one) =>
    occurrenceDates(one, from, to)
      .filter((date) => !materialised.has(occurrenceKey(one.id, date)))
      .map((date) => itemFromOccurrence(one, date)),
  );
}

export function buildCalendarWeek(input: {
  dates: readonly IsoDate[];
  today: IsoDate;
  activities: readonly Activity[];
  series: readonly Series[];
}): CalendarWeek {
  const { dates, today, activities, series } = input;
  const from = dates[0];
  const to = dates.at(-1);
  if (from === undefined || to === undefined) {
    return { days: [], overdue: [], undated: [] };
  }

  const visible = activities.filter((activity) => !activity.cancelled);
  const overdue = visible.filter((activity) => isOverdue(activity, today));
  const undated = visible.filter(
    (activity) => activity.scheduledDate === null && !activity.completed,
  );
  const overdueIds = new Set(overdue.map((activity) => activity.id));

  const scheduled = [
    ...visible
      .filter((activity) => !overdueIds.has(activity.id))
      .map(itemFromActivity),
    ...virtualOccurrences(series, activities, from, to),
  ];

  return {
    days: dates.map((date) => ({
      date,
      isToday: date === today,
      items: scheduled
        .filter((item) => item.date === date)
        .toSorted(byDayOrder),
    })),
    overdue: overdue
      .map(itemFromActivity)
      .toSorted((a, b) => (a.date ?? "").localeCompare(b.date ?? "")),
    undated: undated.map(itemFromActivity).toSorted(byDefaultOrder),
  };
}
