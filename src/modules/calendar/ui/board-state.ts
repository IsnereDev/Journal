import type { CalendarItem, CalendarWeek } from "../domain/calendar-week";

export const OVERDUE_CONTAINER = "overdue";
export const UNDATED_CONTAINER = "undated";

export type BoardChange =
  | {
      readonly kind: "complete";
      readonly key: string;
      readonly completed: boolean;
    }
  | {
      readonly kind: "subtask";
      readonly key: string;
      readonly position: number;
      readonly completed: boolean;
    }
  | {
      readonly kind: "place";
      readonly key: string;
      readonly container: string;
      readonly orderedKeys: readonly string[];
    }
  | { readonly kind: "remove"; readonly key: string };

export function containerOfDay(date: string): string {
  return `day:${date}`;
}

export function dateOfContainer(container: string): string | null {
  return container.startsWith("day:") ? container.slice(4) : null;
}

export function allItems(week: CalendarWeek): CalendarItem[] {
  return [
    ...week.overdue,
    ...week.undated,
    ...week.days.flatMap((d) => d.items),
  ];
}

export function findContainer(week: CalendarWeek, key: string): string | null {
  if (week.overdue.some((item) => item.key === key)) {
    return OVERDUE_CONTAINER;
  }
  if (week.undated.some((item) => item.key === key)) {
    return UNDATED_CONTAINER;
  }
  const day = week.days.find((one) => one.items.some((i) => i.key === key));
  return day ? containerOfDay(day.date) : null;
}

export function itemsOfContainer(
  week: CalendarWeek,
  container: string,
): readonly CalendarItem[] {
  if (container === OVERDUE_CONTAINER) {
    return week.overdue;
  }
  if (container === UNDATED_CONTAINER) {
    return week.undated;
  }
  const date = dateOfContainer(container);
  return week.days.find((day) => day.date === date)?.items ?? [];
}

function mapItems(
  week: CalendarWeek,
  change: (items: readonly CalendarItem[]) => CalendarItem[],
): CalendarWeek {
  return {
    overdue: change(week.overdue),
    undated: change(week.undated),
    days: week.days.map((day) => ({ ...day, items: change(day.items) })),
  };
}

function updateItem(
  week: CalendarWeek,
  key: string,
  update: (item: CalendarItem) => CalendarItem,
): CalendarWeek {
  return mapItems(week, (items) =>
    items.map((item) => (item.key === key ? update(item) : item)),
  );
}

function place(
  week: CalendarWeek,
  key: string,
  container: string,
  orderedKeys: readonly string[],
): CalendarWeek {
  const moving = allItems(week).find((item) => item.key === key);
  if (!moving) {
    return week;
  }
  const without = mapItems(week, (items) =>
    items.filter((item) => item.key !== key),
  );
  const date = dateOfContainer(container);
  const placed = { ...moving, date: date as CalendarItem["date"] };

  const ordered = (items: readonly CalendarItem[]) => {
    const pool = [...items, placed];
    return orderedKeys
      .map((orderedKey) => pool.find((item) => item.key === orderedKey))
      .filter((item): item is CalendarItem => item !== undefined);
  };

  if (container === UNDATED_CONTAINER) {
    return { ...without, undated: [...without.undated, placed] };
  }
  return {
    ...without,
    days: without.days.map((day) =>
      day.date === date ? { ...day, items: ordered(day.items) } : day,
    ),
  };
}

export function applyBoardChange(
  week: CalendarWeek,
  change: BoardChange,
): CalendarWeek {
  switch (change.kind) {
    case "complete":
      return updateItem(week, change.key, (item) => ({
        ...item,
        completed: change.completed,
      }));
    case "subtask":
      return updateItem(week, change.key, (item) => ({
        ...item,
        subtasks: item.subtasks.map((subtask) =>
          subtask.position === change.position
            ? { ...subtask, completed: change.completed }
            : subtask,
        ),
      }));
    case "place":
      return place(week, change.key, change.container, change.orderedKeys);
    case "remove":
      return mapItems(week, (items) =>
        items.filter((item) => item.key !== change.key),
      );
  }
}

export function keysAfterDrop(
  current: readonly string[],
  movingKey: string,
  overKey: string | null,
): string[] {
  const without = current.filter((key) => key !== movingKey);
  if (overKey === null || overKey === movingKey) {
    return current.includes(movingKey) ? [...current] : [...without, movingKey];
  }
  const targetIndex = without.indexOf(overKey);
  if (targetIndex === -1) {
    return [...without, movingKey];
  }
  const movingDown =
    current.includes(movingKey) &&
    current.indexOf(movingKey) < current.indexOf(overKey);
  const insertAt = movingDown ? targetIndex + 1 : targetIndex;
  return [...without.slice(0, insertAt), movingKey, ...without.slice(insertAt)];
}
