import { describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import { anActivity } from "../domain/calendar.fixtures";
import { buildCalendarWeek } from "../domain/calendar-week";
import { buildDayBoard, dayOrderOf } from "../domain/day-board";
import { OVERDUE_CONTAINER } from "./board-state";
import {
  applyDayChange,
  columnOfContainer,
  containerOfColumn,
  findDayContainer,
  itemsOfDayContainer,
} from "./day-board-state";

const today = isoDate("2026-12-02");
const A = "00000000-0000-7000-8000-00000000000a";
const B = "00000000-0000-7000-8000-00000000000b";
const C = "00000000-0000-7000-8000-00000000000c";
const D = "00000000-0000-7000-8000-00000000000d";

const board = buildDayBoard(
  [
    { id: "todo", name: "Hacer", position: 0 },
    { id: "virtual", name: "Virtual", position: 1 },
  ],
  buildCalendarWeek({
    dates: [today],
    today,
    series: [],
    activities: [
      anActivity({ id: A, title: "A", position: 0 }),
      anActivity({ id: B, title: "B", position: 1 }),
      anActivity({ id: C, title: "C", position: 2, columnId: "virtual" }),
      anActivity({ id: D, title: "Atrasada", date: "2026-11-20" }),
    ],
  }),
);

const todo = containerOfColumn("todo");
const virtual = containerOfColumn("virtual");

function titles(container: string, source = board) {
  return itemsOfDayContainer(source, container).map((item) => item.title);
}

describe("containers of the day", () => {
  it("name each column", () => {
    expect(columnOfContainer(todo)).toBe("todo");
    expect(columnOfContainer(OVERDUE_CONTAINER)).toBeNull();
  });

  it("find where an activity is", () => {
    expect(findDayContainer(board, `a:${A}`)).toBe(todo);
    expect(findDayContainer(board, `a:${C}`)).toBe(virtual);
    expect(findDayContainer(board, `a:${D}`)).toBe(OVERDUE_CONTAINER);
    expect(findDayContainer(board, "a:unknown")).toBeNull();
  });

  it("list the activities of a column or of the overdue list", () => {
    expect(titles(todo)).toEqual(["A", "B"]);
    expect(titles(OVERDUE_CONTAINER)).toEqual(["Atrasada"]);
    expect(titles(containerOfColumn("gone"))).toEqual([]);
  });
});

describe("changes shown before the server answers", () => {
  it("move an activity to another column in the dropped order", () => {
    const after = applyDayChange(board, {
      kind: "place",
      key: `a:${A}`,
      columnId: "virtual",
      orderedKeys: [`a:${A}`, `a:${C}`],
    });

    expect(titles(todo, after)).toEqual(["B"]);
    expect(titles(virtual, after)).toEqual(["A", "C"]);
    expect(dayOrderOf(after)).toEqual([`a:${B}`, `a:${A}`, `a:${C}`]);
  });

  it("reorder inside the same column", () => {
    const after = applyDayChange(board, {
      kind: "place",
      key: `a:${B}`,
      columnId: "todo",
      orderedKeys: [`a:${B}`, `a:${A}`],
    });

    expect(titles(todo, after)).toEqual(["B", "A"]);
  });

  it("bring an overdue activity into the day", () => {
    const after = applyDayChange(board, {
      kind: "place",
      key: `a:${D}`,
      columnId: "todo",
      orderedKeys: [`a:${A}`, `a:${B}`, `a:${D}`],
    });

    expect(titles(OVERDUE_CONTAINER, after)).toEqual([]);
    expect(titles(todo, after)).toEqual(["A", "B", "Atrasada"]);
    expect(itemsOfDayContainer(after, todo).at(-1)?.date).toBe(today);
  });

  it("ignore a move of an unknown activity", () => {
    const change = {
      kind: "place" as const,
      key: "a:unknown",
      columnId: "todo",
      orderedKeys: [],
    };

    expect(applyDayChange(board, change)).toEqual(board);
  });

  it("mark an activity as done", () => {
    const after = applyDayChange(board, {
      kind: "complete",
      key: `a:${A}`,
      completed: true,
    });

    expect(itemsOfDayContainer(after, todo)[0]?.completed).toBe(true);
  });

  it("mark a subtask as done", () => {
    const withSubtask = applyDayChange(board, {
      kind: "complete",
      key: `a:${A}`,
      completed: false,
    });
    const source = {
      ...withSubtask,
      columns: withSubtask.columns.map((column) => ({
        ...column,
        items: column.items.map((item) => ({
          ...item,
          subtasks: [{ title: "Paso", position: 0, completed: false }],
        })),
      })),
    };

    const after = applyDayChange(source, {
      kind: "subtask",
      key: `a:${A}`,
      position: 0,
      completed: true,
    });

    expect(itemsOfDayContainer(after, todo)[0]?.subtasks[0]?.completed).toBe(
      true,
    );
    expect(itemsOfDayContainer(after, todo)[1]?.subtasks[0]?.completed).toBe(
      false,
    );
  });

  it("remove an activity", () => {
    const after = applyDayChange(board, { kind: "remove", key: `a:${D}` });

    expect(titles(OVERDUE_CONTAINER, after)).toEqual([]);
    expect(titles(todo, after)).toEqual(["A", "B"]);
  });
});
