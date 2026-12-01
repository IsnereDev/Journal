import { describe, expect, it } from "vitest";
import { isoDate, weekOf } from "@/shared/domain/local-date";
import { anActivity } from "../domain/calendar.fixtures";
import { buildCalendarWeek } from "../domain/calendar-week";
import {
  applyBoardChange,
  containerOfDay,
  dateOfContainer,
  findContainer,
  itemsOfContainer,
  keysAfterDrop,
  OVERDUE_CONTAINER,
  UNDATED_CONTAINER,
} from "./board-state";

const today = isoDate("2026-12-02");
const A = "00000000-0000-7000-8000-00000000000a";
const B = "00000000-0000-7000-8000-00000000000b";
const C = "00000000-0000-7000-8000-00000000000c";
const D = "00000000-0000-7000-8000-00000000000d";

const week = buildCalendarWeek({
  dates: weekOf(today),
  today,
  series: [],
  activities: [
    anActivity({ id: A, title: "A", date: "2026-12-02", position: 0 }),
    anActivity({ id: B, title: "B", date: "2026-12-02", position: 1 }),
    anActivity({ id: C, title: "Atrasada", date: "2026-11-20" }),
    anActivity({ id: D, title: "Sin fecha", date: null }),
  ],
});

const wednesday = containerOfDay("2026-12-02");
const friday = containerOfDay("2026-12-04");

function titles(container: string, source = week) {
  return itemsOfContainer(source, container).map((item) => item.title);
}

describe("containers", () => {
  it("locate every item", () => {
    expect(findContainer(week, `a:${A}`)).toBe(wednesday);
    expect(findContainer(week, `a:${C}`)).toBe(OVERDUE_CONTAINER);
    expect(findContainer(week, `a:${D}`)).toBe(UNDATED_CONTAINER);
    expect(findContainer(week, "a:missing")).toBeNull();
  });

  it("translate between a day and its container", () => {
    expect(dateOfContainer(friday)).toBe("2026-12-04");
    expect(dateOfContainer(UNDATED_CONTAINER)).toBeNull();
  });
});

describe("applyBoardChange", () => {
  it("completes an item", () => {
    const next = applyBoardChange(week, {
      kind: "complete",
      key: `a:${A}`,
      completed: true,
    });

    expect(itemsOfContainer(next, wednesday)[0]?.completed).toBe(true);
    expect(itemsOfContainer(next, wednesday)[1]?.completed).toBe(false);
  });

  it("moves an overdue item to a day", () => {
    const next = applyBoardChange(week, {
      kind: "place",
      key: `a:${C}`,
      container: friday,
      orderedKeys: [`a:${C}`],
    });

    expect(titles(OVERDUE_CONTAINER, next)).toEqual([]);
    expect(titles(friday, next)).toEqual(["Atrasada"]);
    expect(itemsOfContainer(next, friday)[0]?.date).toBe("2026-12-04");
  });

  it("reorders the items of a day", () => {
    const next = applyBoardChange(week, {
      kind: "place",
      key: `a:${B}`,
      container: wednesday,
      orderedKeys: [`a:${B}`, `a:${A}`],
    });

    expect(titles(wednesday, next)).toEqual(["B", "A"]);
  });

  it("sends an item back to the undated tray", () => {
    const next = applyBoardChange(week, {
      kind: "place",
      key: `a:${A}`,
      container: UNDATED_CONTAINER,
      orderedKeys: [],
    });

    expect(titles(wednesday, next)).toEqual(["B"]);
    expect(titles(UNDATED_CONTAINER, next)).toEqual(["Sin fecha", "A"]);
  });

  it("removes an item", () => {
    const next = applyBoardChange(week, { kind: "remove", key: `a:${A}` });

    expect(titles(wednesday, next)).toEqual(["B"]);
  });

  it("ignores a move of an unknown item", () => {
    const next = applyBoardChange(week, {
      kind: "place",
      key: "a:missing",
      container: friday,
      orderedKeys: [],
    });

    expect(next).toBe(week);
  });

  it("checks a subtask", () => {
    const withSubtasks = {
      ...week,
      undated: week.undated.map((item) => ({
        ...item,
        subtasks: [
          { title: "Uno", position: 0, completed: false },
          { title: "Dos", position: 1, completed: false },
        ],
      })),
    };

    const next = applyBoardChange(withSubtasks, {
      kind: "subtask",
      key: `a:${D}`,
      position: 1,
      completed: true,
    });

    expect(next.undated[0]?.subtasks.map((one) => one.completed)).toEqual([
      false,
      true,
    ]);
  });
});

describe("keysAfterDrop", () => {
  it("appends when dropped on an empty area of another day", () => {
    expect(keysAfterDrop(["a", "b"], "x", null)).toEqual(["a", "b", "x"]);
  });

  it("inserts before the card it was dropped on, coming from another day", () => {
    expect(keysAfterDrop(["a", "b"], "x", "b")).toEqual(["a", "x", "b"]);
  });

  it("moves a card down within its day", () => {
    expect(keysAfterDrop(["a", "b", "c"], "a", "c")).toEqual(["b", "c", "a"]);
  });

  it("moves a card up within its day", () => {
    expect(keysAfterDrop(["a", "b", "c"], "c", "a")).toEqual(["c", "a", "b"]);
  });

  it("keeps the order when dropped on itself or on its own day", () => {
    expect(keysAfterDrop(["a", "b"], "a", "a")).toEqual(["a", "b"]);
    expect(keysAfterDrop(["a", "b"], "a", null)).toEqual(["a", "b"]);
  });

  it("appends when the target card is unknown", () => {
    expect(keysAfterDrop(["a"], "x", "ghost")).toEqual(["a", "x"]);
  });
});
