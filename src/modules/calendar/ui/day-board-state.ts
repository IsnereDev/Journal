import type { CalendarItem } from "../domain/calendar-week";
import type { DayBoard } from "../domain/day-board";
import { OVERDUE_CONTAINER } from "./board-state";

const COLUMN_PREFIX = "column:";

export type DayChange =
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
      readonly columnId: string;
      readonly orderedKeys: readonly string[];
    }
  | { readonly kind: "remove"; readonly key: string };

export function containerOfColumn(columnId: string): string {
  return `${COLUMN_PREFIX}${columnId}`;
}

export function columnOfContainer(container: string): string | null {
  return container.startsWith(COLUMN_PREFIX)
    ? container.slice(COLUMN_PREFIX.length)
    : null;
}

export function allDayItems(board: DayBoard): CalendarItem[] {
  return [...board.overdue, ...board.columns.flatMap((column) => column.items)];
}

export function findDayContainer(board: DayBoard, key: string): string | null {
  if (board.overdue.some((item) => item.key === key)) {
    return OVERDUE_CONTAINER;
  }
  const column = board.columns.find((one) =>
    one.items.some((item) => item.key === key),
  );
  return column ? containerOfColumn(column.id) : null;
}

export function itemsOfDayContainer(
  board: DayBoard,
  container: string,
): readonly CalendarItem[] {
  if (container === OVERDUE_CONTAINER) {
    return board.overdue;
  }
  const columnId = columnOfContainer(container);
  return board.columns.find((column) => column.id === columnId)?.items ?? [];
}

function mapItems(
  board: DayBoard,
  change: (items: readonly CalendarItem[]) => CalendarItem[],
): DayBoard {
  return {
    ...board,
    overdue: change(board.overdue),
    columns: board.columns.map((column) => ({
      ...column,
      items: change(column.items),
    })),
  };
}

function updateItem(
  board: DayBoard,
  key: string,
  update: (item: CalendarItem) => CalendarItem,
): DayBoard {
  return mapItems(board, (items) =>
    items.map((item) => (item.key === key ? update(item) : item)),
  );
}

function place(
  board: DayBoard,
  key: string,
  columnId: string,
  orderedKeys: readonly string[],
): DayBoard {
  const moving = allDayItems(board).find((item) => item.key === key);
  if (!moving) {
    return board;
  }
  const without = mapItems(board, (items) =>
    items.filter((item) => item.key !== key),
  );
  const placed: CalendarItem = { ...moving, columnId, date: board.date };
  return {
    ...without,
    columns: without.columns.map((column) => {
      if (column.id !== columnId) {
        return column;
      }
      const pool = [...column.items, placed];
      return {
        ...column,
        items: orderedKeys
          .map((orderedKey) => pool.find((item) => item.key === orderedKey))
          .filter((item): item is CalendarItem => item !== undefined),
      };
    }),
  };
}

export function applyDayChange(board: DayBoard, change: DayChange): DayBoard {
  switch (change.kind) {
    case "complete":
      return updateItem(board, change.key, (item) => ({
        ...item,
        completed: change.completed,
      }));
    case "subtask":
      return updateItem(board, change.key, (item) => ({
        ...item,
        subtasks: item.subtasks.map((subtask) =>
          subtask.position === change.position
            ? { ...subtask, completed: change.completed }
            : subtask,
        ),
      }));
    case "place":
      return place(board, change.key, change.columnId, change.orderedKeys);
    case "remove":
      return mapItems(board, (items) =>
        items.filter((item) => item.key !== change.key),
      );
  }
}
