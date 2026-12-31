import { describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import { anActivity } from "./calendar.fixtures";
import { buildCalendarWeek } from "./calendar-week";
import { buildDayBoard, dayOrderOf } from "./day-board";
import type { WorkColumn } from "./work-column";

const today = isoDate("2026-12-02");
const A = "00000000-0000-7000-8000-00000000000a";
const B = "00000000-0000-7000-8000-00000000000b";
const C = "00000000-0000-7000-8000-00000000000c";
const D = "00000000-0000-7000-8000-00000000000d";

const columns: WorkColumn[] = [
  { id: "todo", name: "Hacer", position: 0 },
  { id: "waiting", name: "Esperar en T3", position: 1 },
  { id: "virtual", name: "Virtual", position: 2 },
];

function board(activities: Parameters<typeof anActivity>[0][]) {
  const view = buildCalendarWeek({
    dates: [today],
    today,
    series: [],
    activities: activities.map(anActivity),
  });
  return buildDayBoard(columns, view);
}

function titles(view: ReturnType<typeof board>, columnId: string) {
  return view.columns
    .find((column) => column.id === columnId)
    ?.items.map((item) => item.title);
}

describe("the day board", () => {
  it("puts each activity in its column, in the order of the day", () => {
    const view = board([
      { id: A, title: "A", columnId: "waiting", position: 1 },
      { id: B, title: "B", columnId: "waiting", position: 0 },
      { id: C, title: "C", columnId: "virtual", position: 2 },
    ]);

    expect(titles(view, "todo")).toEqual([]);
    expect(titles(view, "waiting")).toEqual(["B", "A"]);
    expect(titles(view, "virtual")).toEqual(["C"]);
  });

  it("puts an activity without a column in the first one", () => {
    const view = board([{ id: A, title: "A", columnId: null }]);

    expect(titles(view, "todo")).toEqual(["A"]);
  });

  it("puts an activity of a column that no longer exists in the first one", () => {
    const view = board([{ id: A, title: "A", columnId: "gone" }]);

    expect(titles(view, "todo")).toEqual(["A"]);
  });

  it("keeps the columns in their position", () => {
    const view = buildDayBoard(
      [
        { id: "second", name: "Dos", position: 1 },
        { id: "first", name: "Uno", position: 0 },
      ],
      buildCalendarWeek({ dates: [today], today, series: [], activities: [] }),
    );

    expect(view.columns.map((column) => column.name)).toEqual(["Uno", "Dos"]);
  });

  it("shows the overdue activities apart from the columns", () => {
    const view = board([
      { id: A, title: "Hoy" },
      { id: D, title: "Atrasada", date: "2026-11-20", columnId: "virtual" },
    ]);

    expect(view.overdue.map((item) => item.title)).toEqual(["Atrasada"]);
    expect(titles(view, "virtual")).toEqual([]);
    expect(view.date).toBe(today);
    expect(view.isToday).toBe(true);
  });

  it("lists the whole day column by column", () => {
    const view = board([
      { id: A, title: "A", columnId: "virtual", position: 0 },
      { id: B, title: "B", columnId: "todo", position: 1 },
      { id: C, title: "C", columnId: "todo", position: 2 },
    ]);

    expect(dayOrderOf(view)).toEqual([`a:${B}`, `a:${C}`, `a:${A}`]);
  });
});
