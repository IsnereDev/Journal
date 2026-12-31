import type { IsoDate } from "@/shared/domain/local-date";
import type { Activity, ActivityContent, Series } from "../domain/activity";
import type { CalendarKind } from "../domain/activity-style";
import type { WorkColumn } from "../domain/work-column";

export type DateRange = {
  readonly from: IsoDate;
  readonly to: IsoDate;
};

export type NewActivity = ActivityContent & {
  readonly calendar: CalendarKind;
  readonly scheduledDate: IsoDate | null;
  readonly seriesId: string | null;
  readonly occurrenceDate: IsoDate | null;
  readonly columnId: string | null;
  readonly subtaskTitles: readonly string[];
};

export type ActivityPatch = Partial<ActivityContent> & {
  readonly scheduledDate?: IsoDate | null;
  readonly completed?: boolean;
  readonly cancelled?: boolean;
  readonly columnId?: string | null;
};

export type NewSeries = ActivityContent & {
  readonly calendar: CalendarKind;
  readonly rrule: string;
  readonly startsOn: IsoDate;
  readonly endsOn: IsoDate | null;
  readonly previousSeriesId: string | null;
  readonly subtaskTitles: readonly string[];
};

export type SeriesPatch = Partial<ActivityContent> & {
  readonly rrule?: string;
  readonly endsOn?: IsoDate | null;
};

export type ActivityPosition = {
  readonly activityId: string;
  readonly position: number;
};

export interface CalendarRepository {
  inTransaction<T>(
    work: (calendar: CalendarRepository) => Promise<T>,
  ): Promise<T>;
  listActivities(
    userId: string,
    calendar: CalendarKind,
    range: DateRange,
  ): Promise<Activity[]>;
  listOverdue(
    userId: string,
    calendar: CalendarKind,
    before: IsoDate,
  ): Promise<Activity[]>;
  listUndated(userId: string, calendar: CalendarKind): Promise<Activity[]>;
  listSeries(
    userId: string,
    calendar: CalendarKind,
    range: DateRange,
  ): Promise<Series[]>;
  findActivity(userId: string, activityId: string): Promise<Activity | null>;
  findOccurrence(
    userId: string,
    seriesId: string,
    date: IsoDate,
  ): Promise<Activity | null>;
  findSeries(userId: string, seriesId: string): Promise<Series | null>;
  insertActivity(userId: string, activity: NewActivity): Promise<string>;
  updateActivity(
    userId: string,
    activityId: string,
    patch: ActivityPatch,
  ): Promise<void>;
  deleteActivity(userId: string, activityId: string): Promise<void>;
  insertSeries(userId: string, series: NewSeries): Promise<string>;
  updateSeries(
    userId: string,
    seriesId: string,
    patch: SeriesPatch,
  ): Promise<void>;
  replaceSeriesSubtasks(
    userId: string,
    seriesId: string,
    titles: readonly string[],
  ): Promise<void>;
  deleteSeries(userId: string, seriesId: string): Promise<void>;
  deleteSeriesWithAllSegments(userId: string, seriesId: string): Promise<void>;
  deleteLaterSegments(userId: string, seriesId: string): Promise<void>;
  detachCompletedOccurrences(
    userId: string,
    seriesId: string,
    from: IsoDate,
  ): Promise<void>;
  deleteOccurrencesFrom(
    userId: string,
    seriesId: string,
    from: IsoDate,
  ): Promise<void>;
  moveOccurrencesToSeries(
    userId: string,
    fromSeriesId: string,
    toSeriesId: string,
    from: IsoDate,
  ): Promise<void>;
  updatePendingOccurrences(
    userId: string,
    seriesId: string,
    from: IsoDate,
    content: ActivityContent,
  ): Promise<void>;
  savePositions(
    userId: string,
    positions: readonly ActivityPosition[],
  ): Promise<void>;
  addSubtask(userId: string, activityId: string, title: string): Promise<void>;
  setSubtaskCompleted(
    userId: string,
    activityId: string,
    position: number,
    completed: boolean,
  ): Promise<void>;
  deleteSubtask(
    userId: string,
    activityId: string,
    position: number,
  ): Promise<void>;
  listColumns(userId: string, calendar: CalendarKind): Promise<WorkColumn[]>;
  lockColumns(userId: string, calendar: CalendarKind): Promise<void>;
  findColumn(
    userId: string,
    calendar: CalendarKind,
    columnId: string,
  ): Promise<WorkColumn | null>;
  insertColumn(
    userId: string,
    calendar: CalendarKind,
    name: string,
    position: number,
  ): Promise<string>;
  renameColumn(userId: string, columnId: string, name: string): Promise<void>;
  deleteColumn(userId: string, columnId: string): Promise<void>;
  saveColumnPositions(
    userId: string,
    orderedColumnIds: readonly string[],
  ): Promise<void>;
}
