import type { IsoDate } from "@/shared/domain/local-date";
import type { CalendarItem, CalendarWeek } from "./calendar-week";
import type { WorkColumn } from "./work-column";

export type DayColumn = {
  readonly id: string;
  readonly name: string;
  readonly items: readonly CalendarItem[];
};

export type DayBoard = {
  readonly date: IsoDate | null;
  readonly isToday: boolean;
  readonly columns: readonly DayColumn[];
  readonly overdue: readonly CalendarItem[];
};

export function buildDayBoard(
  columns: readonly WorkColumn[],
  view: CalendarWeek,
): DayBoard {
  const ordered = columns.toSorted((a, b) => a.position - b.position);
  const day = view.days[0];
  const items = day?.items ?? [];
  const known = new Set(ordered.map((column) => column.id));
  const firstId = ordered[0]?.id;
  const columnOf = (item: CalendarItem) =>
    item.columnId !== null && known.has(item.columnId)
      ? item.columnId
      : firstId;

  return {
    date: day?.date ?? null,
    isToday: day?.isToday ?? false,
    columns: ordered.map((column) => ({
      id: column.id,
      name: column.name,
      items: items.filter((item) => columnOf(item) === column.id),
    })),
    overdue: view.overdue,
  };
}

export function dayOrderOf(board: DayBoard): string[] {
  return board.columns.flatMap((column) =>
    column.items.map((item) => item.key),
  );
}
