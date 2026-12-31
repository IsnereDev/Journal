import { addDays, type IsoDate, weekOf } from "@/shared/domain/local-date";
import { err, ok, type Result } from "@/shared/domain/result";
import {
  type Activity,
  type ActivityContent,
  type ContentError,
  type ContentInput,
  normalizeContent,
  type Series,
} from "../domain/activity";
import type { CalendarKind } from "../domain/activity-style";
import { buildCalendarWeek, type CalendarWeek } from "../domain/calendar-week";
import { buildDayBoard, type DayBoard } from "../domain/day-board";
import { activityKey, parseItemKey } from "../domain/item-key";
import {
  dateOfNthOccurrence,
  fromRRule,
  isOccurrence,
  normalizeRecurrence,
  type Recurrence,
  type RecurrenceError,
  toRRule,
} from "../domain/recurrence";
import {
  type ColumnDirection,
  type ColumnError,
  canAddColumn,
  DEFAULT_COLUMN_NAMES,
  normalizeColumnName,
  reorderedColumnIds,
  type WorkColumn,
} from "../domain/work-column";
import type { CalendarRepository } from "./ports";

export type CalendarError =
  | "not_found"
  | "date_required"
  | "invalid_end"
  | "invalid_subtask"
  | "too_many_columns"
  | "last_column"
  | ColumnError
  | ContentError
  | RecurrenceError;

export type SeriesEnd =
  | { readonly kind: "never" }
  | { readonly kind: "on"; readonly date: IsoDate }
  | { readonly kind: "after"; readonly count: number };

export type Repeat = {
  readonly recurrence: Recurrence;
  readonly end: SeriesEnd;
};

export type NewActivityInput = {
  readonly content: ContentInput;
  readonly date: IsoDate | null;
  readonly subtasks: readonly string[];
  readonly repeat: Repeat | null;
  readonly columnId?: string | null;
};

export type EditScope = "this" | "following";
export type DeleteScope = "this" | "following" | "all";

export type ItemEdit = {
  readonly content: ContentInput;
  readonly date?: IsoDate | null;
  readonly recurrence?: Recurrence;
  readonly subtasks?: readonly string[];
};

export type ItemDetails = {
  readonly content: ActivityContent;
  readonly date: IsoDate | null;
  readonly recurrence: Recurrence | null;
  readonly subtasks: readonly string[];
};

const SUBTASK_MAX_LENGTH = 120;

function cleanTitles(titles: readonly string[]): string[] {
  return titles
    .map((title) => title.trim().slice(0, SUBTASK_MAX_LENGTH))
    .filter((title) => title.length > 0);
}

function contentOf(source: ActivityContent): ActivityContent {
  return {
    title: source.title,
    icon: source.icon,
    color: source.color,
    notes: source.notes,
    importance: source.importance,
    startTime: source.startTime,
    endTime: source.endTime,
  };
}

function resolveEnd(
  end: SeriesEnd,
  rrule: string,
  startsOn: IsoDate,
): Result<IsoDate | null, CalendarError> {
  if (end.kind === "never") {
    return ok(null);
  }
  if (end.kind === "on") {
    return end.date >= startsOn ? ok(end.date) : err("invalid_end");
  }
  const last = dateOfNthOccurrence(rrule, startsOn, end.count);
  return last ? ok(last) : err("invalid_end");
}

function buildUseCases(calendar: CalendarRepository) {
  async function loadRange(
    userId: string,
    kind: CalendarKind,
    dates: readonly IsoDate[],
    today: IsoDate,
  ): Promise<CalendarWeek> {
    const from = dates[0];
    const to = dates.at(-1);
    if (from === undefined || to === undefined) {
      return { days: [], overdue: [], undated: [] };
    }
    const range = { from, to };
    const [inRange, overdue, undated, series] = await Promise.all([
      calendar.listActivities(userId, kind, range),
      calendar.listOverdue(userId, kind, today),
      calendar.listUndated(userId, kind),
      calendar.listSeries(userId, kind, range),
    ]);
    const unique = new Map<string, Activity>();
    for (const activity of [...inRange, ...overdue, ...undated]) {
      unique.set(activity.id, activity);
    }
    return buildCalendarWeek({
      dates,
      today,
      activities: [...unique.values()],
      series,
    });
  }

  function getWeek(
    userId: string,
    kind: CalendarKind,
    anyDayOfWeek: IsoDate,
    today: IsoDate,
  ) {
    return loadRange(userId, kind, weekOf(anyDayOfWeek), today);
  }

  function getDates(
    userId: string,
    kind: CalendarKind,
    dates: readonly IsoDate[],
    today: IsoDate,
  ) {
    return loadRange(userId, kind, dates, today);
  }

  async function materialise(
    userId: string,
    key: string,
  ): Promise<Activity | null> {
    const ref = parseItemKey(key);
    if (!ref) {
      return null;
    }
    if (ref.kind === "activity") {
      return calendar.findActivity(userId, ref.activityId);
    }
    const existing = await calendar.findOccurrence(
      userId,
      ref.seriesId,
      ref.date,
    );
    if (existing) {
      return existing;
    }
    const series = await calendar.findSeries(userId, ref.seriesId);
    if (!series || !isOccurrence(series, ref.date)) {
      return null;
    }
    const activityId = await calendar.insertActivity(userId, {
      ...contentOf(series),
      calendar: series.calendar,
      scheduledDate: ref.date,
      seriesId: series.id,
      occurrenceDate: ref.date,
      columnId: null,
      subtaskTitles: series.subtaskTitles,
    });
    return calendar.findActivity(userId, activityId);
  }

  async function seriesContext(
    userId: string,
    key: string,
  ): Promise<{ series: Series; date: IsoDate } | null> {
    const ref = parseItemKey(key);
    if (!ref) {
      return null;
    }
    if (ref.kind === "occurrence") {
      const series = await calendar.findSeries(userId, ref.seriesId);
      return series && isOccurrence(series, ref.date)
        ? { series, date: ref.date }
        : null;
    }
    const activity = await calendar.findActivity(userId, ref.activityId);
    if (!activity?.seriesId || !activity.occurrenceDate) {
      return null;
    }
    const series = await calendar.findSeries(userId, activity.seriesId);
    return series ? { series, date: activity.occurrenceDate } : null;
  }

  async function createActivity(
    userId: string,
    kind: CalendarKind,
    input: NewActivityInput,
  ): Promise<Result<void, CalendarError>> {
    const content = normalizeContent(input.content);
    if (!content.ok) {
      return content;
    }
    const subtaskTitles = cleanTitles(input.subtasks);

    if (!input.repeat) {
      const columnId = input.columnId ?? null;
      if (columnId && !(await calendar.findColumn(userId, kind, columnId))) {
        return err("not_found");
      }
      await calendar.insertActivity(userId, {
        ...content.value,
        calendar: kind,
        scheduledDate: input.date,
        seriesId: null,
        occurrenceDate: null,
        columnId,
        subtaskTitles,
      });
      return ok();
    }

    if (!input.date) {
      return err("date_required");
    }
    const recurrence = normalizeRecurrence(input.repeat.recurrence);
    if (!recurrence.ok) {
      return recurrence;
    }
    const rrule = toRRule(recurrence.value);
    const endsOn = resolveEnd(input.repeat.end, rrule, input.date);
    if (!endsOn.ok) {
      return endsOn;
    }
    await calendar.insertSeries(userId, {
      ...content.value,
      calendar: kind,
      rrule,
      startsOn: input.date,
      endsOn: endsOn.value,
      previousSeriesId: null,
      subtaskTitles,
    });
    return ok();
  }

  async function getItemDetails(
    userId: string,
    key: string,
  ): Promise<ItemDetails | null> {
    const context = await seriesContext(userId, key);
    const ref = parseItemKey(key);
    if (ref?.kind === "activity") {
      const activity = await calendar.findActivity(userId, ref.activityId);
      if (!activity) {
        return null;
      }
      return {
        content: contentOf(activity),
        date: activity.scheduledDate,
        recurrence: context ? fromRRule(context.series.rrule) : null,
        subtasks: activity.subtasks.map((subtask) => subtask.title),
      };
    }
    if (!context) {
      return null;
    }
    return {
      content: contentOf(context.series),
      date: context.date,
      recurrence: fromRRule(context.series.rrule),
      subtasks: context.series.subtaskTitles,
    };
  }

  async function editFollowing(
    userId: string,
    key: string,
    content: ActivityContent,
    edit: ItemEdit,
  ): Promise<Result<void, CalendarError>> {
    const context = await seriesContext(userId, key);
    if (!context) {
      return err("not_found");
    }
    const { series, date } = context;

    let rrule = series.rrule;
    if (edit.recurrence) {
      const recurrence = normalizeRecurrence(edit.recurrence);
      if (!recurrence.ok) {
        return recurrence;
      }
      rrule = toRRule(recurrence.value);
    }
    const subtaskTitles = edit.subtasks
      ? cleanTitles(edit.subtasks)
      : series.subtaskTitles;
    const ruleChanged = rrule !== series.rrule;

    if (ruleChanged) {
      await calendar.detachCompletedOccurrences(userId, series.id, date);
      await calendar.deleteOccurrencesFrom(userId, series.id, date);
    }

    if (date <= series.startsOn) {
      await calendar.updateSeries(userId, series.id, { ...content, rrule });
      await calendar.replaceSeriesSubtasks(userId, series.id, subtaskTitles);
      await calendar.updatePendingOccurrences(userId, series.id, date, content);
      return ok();
    }

    await calendar.updateSeries(userId, series.id, {
      endsOn: addDays(date, -1),
    });
    const newSeriesId = await calendar.insertSeries(userId, {
      ...content,
      calendar: series.calendar,
      rrule,
      startsOn: date,
      endsOn: series.endsOn,
      previousSeriesId: series.id,
      subtaskTitles,
    });
    await calendar.moveOccurrencesToSeries(
      userId,
      series.id,
      newSeriesId,
      date,
    );
    await calendar.updatePendingOccurrences(userId, newSeriesId, date, content);
    return ok();
  }

  async function updateItem(
    userId: string,
    key: string,
    edit: ItemEdit,
    scope: EditScope,
  ): Promise<Result<void, CalendarError>> {
    const content = normalizeContent(edit.content);
    if (!content.ok) {
      return content;
    }
    if (scope === "following") {
      return editFollowing(userId, key, content.value, edit);
    }
    const activity = await materialise(userId, key);
    if (!activity) {
      return err("not_found");
    }
    await calendar.updateActivity(userId, activity.id, {
      ...content.value,
      ...(edit.date === undefined ? {} : { scheduledDate: edit.date }),
      ...(edit.date === null ? { completed: false } : {}),
    });
    return ok();
  }

  async function setCompleted(
    userId: string,
    key: string,
    completed: boolean,
    today: IsoDate,
  ): Promise<Result<void, CalendarError>> {
    const activity = await materialise(userId, key);
    if (!activity) {
      return err("not_found");
    }
    const completesUndated = completed && activity.scheduledDate === null;
    await calendar.updateActivity(userId, activity.id, {
      completed,
      ...(completesUndated ? { scheduledDate: today } : {}),
    });
    return ok();
  }

  async function reorderDay(
    userId: string,
    date: IsoDate,
    orderedKeys: readonly string[],
  ): Promise<void> {
    const positions = [];
    for (const key of orderedKeys) {
      const activity = await materialise(userId, key);
      if (activity?.scheduledDate === date) {
        positions.push({
          activityId: activity.id,
          position: positions.length,
        });
      }
    }
    await calendar.savePositions(userId, positions);
  }

  async function moveItem(
    userId: string,
    key: string,
    toDate: IsoDate | null,
    orderedKeys: readonly string[],
  ): Promise<Result<void, CalendarError>> {
    const activity = await materialise(userId, key);
    if (!activity) {
      return err("not_found");
    }
    await calendar.updateActivity(userId, activity.id, {
      scheduledDate: toDate,
      ...(toDate === null ? { completed: false } : {}),
    });
    if (toDate && orderedKeys.length > 0) {
      await reorderDay(userId, toDate, orderedKeys);
    }
    return ok();
  }

  type CopySource = {
    readonly key: string;
    readonly kind: CalendarKind;
    readonly content: ActivityContent;
    readonly date: IsoDate | null;
    readonly columnId: string | null;
    readonly subtaskTitles: readonly string[];
  };

  async function copySourceOf(
    userId: string,
    key: string,
  ): Promise<CopySource | null> {
    const ref = parseItemKey(key);
    if (!ref) {
      return null;
    }
    const activity =
      ref.kind === "activity"
        ? await calendar.findActivity(userId, ref.activityId)
        : await calendar.findOccurrence(userId, ref.seriesId, ref.date);
    if (activity) {
      return {
        key: activityKey(activity.id),
        kind: activity.calendar,
        content: contentOf(activity),
        date: activity.scheduledDate,
        columnId: activity.columnId,
        subtaskTitles: activity.subtasks.map((subtask) => subtask.title),
      };
    }
    if (ref.kind !== "occurrence") {
      return null;
    }
    const series = await calendar.findSeries(userId, ref.seriesId);
    if (!series || !isOccurrence(series, ref.date)) {
      return null;
    }
    return {
      key,
      kind: series.calendar,
      content: contentOf(series),
      date: ref.date,
      columnId: null,
      subtaskTitles: series.subtaskTitles,
    };
  }

  function insertAfter(
    keys: readonly string[],
    anchor: string,
    key: string,
  ): string[] {
    const others = keys.filter((one) => one !== key);
    const at = others.indexOf(anchor);
    return at === -1
      ? [...others, key]
      : [...others.slice(0, at + 1), key, ...others.slice(at + 1)];
  }

  async function duplicateItem(
    userId: string,
    key: string,
    today: IsoDate,
  ): Promise<Result<void, CalendarError>> {
    const source = await copySourceOf(userId, key);
    if (!source) {
      return err("not_found");
    }
    const copyId = await calendar.insertActivity(userId, {
      ...source.content,
      calendar: source.kind,
      scheduledDate: source.date,
      seriesId: null,
      occurrenceDate: null,
      columnId: source.columnId,
      subtaskTitles: source.subtaskTitles,
    });
    if (source.date) {
      const view = await loadRange(userId, source.kind, [source.date], today);
      const keys = view.days[0]?.items.map((item) => item.key) ?? [];
      await reorderDay(
        userId,
        source.date,
        insertAfter(keys, source.key, activityKey(copyId)),
      );
    }
    return ok();
  }

  async function deleteItem(
    userId: string,
    key: string,
    scope: DeleteScope,
  ): Promise<Result<void, CalendarError>> {
    const context = await seriesContext(userId, key);

    if (!context) {
      const ref = parseItemKey(key);
      if (ref?.kind !== "activity") {
        return err("not_found");
      }
      await calendar.deleteActivity(userId, ref.activityId);
      return ok();
    }

    const { series, date } = context;
    if (scope === "this") {
      const activity = await materialise(userId, key);
      if (!activity) {
        return err("not_found");
      }
      await calendar.updateActivity(userId, activity.id, { cancelled: true });
      return ok();
    }
    if (scope === "all") {
      await calendar.deleteSeriesWithAllSegments(userId, series.id);
      return ok();
    }
    await calendar.deleteLaterSegments(userId, series.id);
    if (date <= series.startsOn) {
      await calendar.deleteSeries(userId, series.id);
      return ok();
    }
    await calendar.deleteOccurrencesFrom(userId, series.id, date);
    await calendar.updateSeries(userId, series.id, {
      endsOn: addDays(date, -1),
    });
    return ok();
  }

  async function addSubtask(
    userId: string,
    key: string,
    title: string,
  ): Promise<Result<void, CalendarError>> {
    const [cleaned] = cleanTitles([title]);
    if (!cleaned) {
      return err("invalid_subtask");
    }
    const activity = await materialise(userId, key);
    if (!activity) {
      return err("not_found");
    }
    await calendar.addSubtask(userId, activity.id, cleaned);
    return ok();
  }

  async function setSubtaskCompleted(
    userId: string,
    key: string,
    position: number,
    completed: boolean,
  ): Promise<Result<void, CalendarError>> {
    const activity = await materialise(userId, key);
    if (!activity) {
      return err("not_found");
    }
    await calendar.setSubtaskCompleted(
      userId,
      activity.id,
      position,
      completed,
    );
    return ok();
  }

  async function deleteSubtask(
    userId: string,
    key: string,
    position: number,
  ): Promise<Result<void, CalendarError>> {
    const activity = await materialise(userId, key);
    if (!activity) {
      return err("not_found");
    }
    await calendar.deleteSubtask(userId, activity.id, position);
    return ok();
  }

  async function ensureColumns(
    userId: string,
    kind: CalendarKind,
  ): Promise<WorkColumn[]> {
    const existing = await calendar.listColumns(userId, kind);
    if (existing.length > 0) {
      return existing;
    }
    await calendar.lockColumns(userId, kind);
    const afterLock = await calendar.listColumns(userId, kind);
    if (afterLock.length > 0) {
      return afterLock;
    }
    for (const [position, name] of DEFAULT_COLUMN_NAMES.entries()) {
      await calendar.insertColumn(userId, kind, name, position);
    }
    return calendar.listColumns(userId, kind);
  }

  async function createColumn(
    userId: string,
    kind: CalendarKind,
    name: string,
  ): Promise<Result<void, CalendarError>> {
    const cleaned = normalizeColumnName(name);
    if (!cleaned.ok) {
      return cleaned;
    }
    await calendar.lockColumns(userId, kind);
    const columns = await ensureColumns(userId, kind);
    if (!canAddColumn(columns.length)) {
      return err("too_many_columns");
    }
    const last = Math.max(...columns.map((column) => column.position));
    await calendar.insertColumn(userId, kind, cleaned.value, last + 1);
    return ok();
  }

  async function renameColumn(
    userId: string,
    kind: CalendarKind,
    columnId: string,
    name: string,
  ): Promise<Result<void, CalendarError>> {
    const cleaned = normalizeColumnName(name);
    if (!cleaned.ok) {
      return cleaned;
    }
    if (!(await calendar.findColumn(userId, kind, columnId))) {
      return err("not_found");
    }
    await calendar.renameColumn(userId, columnId, cleaned.value);
    return ok();
  }

  async function moveColumn(
    userId: string,
    kind: CalendarKind,
    columnId: string,
    direction: ColumnDirection,
  ): Promise<Result<void, CalendarError>> {
    await calendar.lockColumns(userId, kind);
    const ids = (await calendar.listColumns(userId, kind)).map(
      (column) => column.id,
    );
    if (!ids.includes(columnId)) {
      return err("not_found");
    }
    await calendar.saveColumnPositions(
      userId,
      reorderedColumnIds(ids, columnId, direction),
    );
    return ok();
  }

  async function deleteColumn(
    userId: string,
    kind: CalendarKind,
    columnId: string,
  ): Promise<Result<void, CalendarError>> {
    await calendar.lockColumns(userId, kind);
    const ids = (await calendar.listColumns(userId, kind)).map(
      (column) => column.id,
    );
    if (!ids.includes(columnId)) {
      return err("not_found");
    }
    if (ids.length === 1) {
      return err("last_column");
    }
    await calendar.deleteColumn(userId, columnId);
    await calendar.saveColumnPositions(
      userId,
      ids.filter((id) => id !== columnId),
    );
    return ok();
  }

  async function placeInColumn(
    userId: string,
    kind: CalendarKind,
    key: string,
    target: { readonly columnId: string; readonly date: IsoDate },
    orderedKeys: readonly string[],
  ): Promise<Result<void, CalendarError>> {
    if (!(await calendar.findColumn(userId, kind, target.columnId))) {
      return err("not_found");
    }
    const activity = await materialise(userId, key);
    if (!activity || activity.calendar !== kind) {
      return err("not_found");
    }
    await calendar.updateActivity(userId, activity.id, {
      columnId: target.columnId,
      scheduledDate: target.date,
    });
    await reorderDay(userId, target.date, orderedKeys);
    return ok();
  }

  return {
    ensureColumns,
    createColumn,
    renameColumn,
    moveColumn,
    deleteColumn,
    placeInColumn,
    getWeek,
    getDates,
    getItemDetails,
    createActivity,
    updateItem,
    setCompleted,
    moveItem,
    reorderDay,
    duplicateItem,
    deleteItem,
    addSubtask,
    setSubtaskCompleted,
    deleteSubtask,
  };
}

type UseCases = ReturnType<typeof buildUseCases>;

export function createCalendarUseCases(calendar: CalendarRepository) {
  const useCases = buildUseCases(calendar);

  function atomic<Arguments extends unknown[], Outcome>(
    select: (scoped: UseCases) => (...input: Arguments) => Promise<Outcome>,
  ) {
    return (...input: Arguments): Promise<Outcome> =>
      calendar.inTransaction((transaction) =>
        select(buildUseCases(transaction))(...input),
      );
  }

  const ensureColumns = atomic((scoped) => scoped.ensureColumns);

  async function getDay(
    userId: string,
    kind: CalendarKind,
    date: IsoDate,
    today: IsoDate,
  ): Promise<DayBoard> {
    const columns = await ensureColumns(userId, kind);
    return buildDayBoard(
      columns,
      await useCases.getDates(userId, kind, [date], today),
    );
  }

  return {
    getDay,
    createColumn: atomic((scoped) => scoped.createColumn),
    renameColumn: atomic((scoped) => scoped.renameColumn),
    moveColumn: atomic((scoped) => scoped.moveColumn),
    deleteColumn: atomic((scoped) => scoped.deleteColumn),
    placeInColumn: atomic((scoped) => scoped.placeInColumn),
    getWeek: useCases.getWeek,
    getDates: useCases.getDates,
    getItemDetails: useCases.getItemDetails,
    createActivity: atomic((scoped) => scoped.createActivity),
    updateItem: atomic((scoped) => scoped.updateItem),
    setCompleted: atomic((scoped) => scoped.setCompleted),
    moveItem: atomic((scoped) => scoped.moveItem),
    reorderDay: atomic((scoped) => scoped.reorderDay),
    duplicateItem: atomic((scoped) => scoped.duplicateItem),
    deleteItem: atomic((scoped) => scoped.deleteItem),
    addSubtask: atomic((scoped) => scoped.addSubtask),
    setSubtaskCompleted: atomic((scoped) => scoped.setSubtaskCompleted),
    deleteSubtask: atomic((scoped) => scoped.deleteSubtask),
  };
}

export type CalendarUseCases = ReturnType<typeof createCalendarUseCases>;
