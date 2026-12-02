import { describe, expect, it } from "vitest";
import { isoDate, weekOf } from "@/shared/domain/local-date";
import { aHabit } from "./habit.fixtures";
import { buildHabitWeek } from "./week";

const today = isoDate("2026-12-02");
const currentWeek = weekOf(today);
const previousWeek = weekOf(isoDate("2026-11-25"));

describe("buildHabitWeek", () => {
  it("builds the seven days of the week without anyone creating them", () => {
    const week = buildHabitWeek([aHabit()], currentWeek, today);

    expect(week.days.map((day) => day.date)).toEqual(currentWeek);
    expect(week.days.filter((day) => day.isToday)).toHaveLength(1);
  });

  it("marks each cell according to the day and the habit", () => {
    const habit = aHabit({
      startedOn: "2026-12-01",
      completed: ["2026-12-01"],
    });

    const [row] = buildHabitWeek([habit], currentWeek, today).habits;

    expect(row?.cells.map((cell) => cell.state)).toEqual([
      "not_applicable",
      "done",
      "pending",
      "future",
      "future",
      "future",
      "future",
    ]);
  });

  it("marks an unchecked past day as missed", () => {
    const [row] = buildHabitWeek([aHabit()], currentWeek, today).habits;

    expect(row?.cells[0]?.state).toBe("missed");
  });

  it("disables the days outside the fixed weekdays", () => {
    const habit = aHabit({ weekdays: [1, 2, 4] });

    const [row] = buildHabitWeek([habit], currentWeek, today).habits;

    expect(row?.cells[2]?.state).toBe("not_applicable");
    expect(row?.cells[3]?.state).toBe("future");
  });

  it("computes the percentage of each day", () => {
    const habits = [
      aHabit({ id: "a", completed: ["2026-12-01"] }),
      aHabit({ id: "b" }),
    ];

    const week = buildHabitWeek(habits, currentWeek, today);

    expect(week.days[1]?.completion.percent).toBe(50);
  });

  it("hides an archived habit from the current week", () => {
    const archived = aHabit({
      periods: [{ startedOn: "2026-01-01", archivedOn: "2026-12-02" }],
    });

    expect(buildHabitWeek([archived], currentWeek, today).habits).toEqual([]);
  });

  it("still shows an archived habit in the past weeks it was active", () => {
    const archived = aHabit({
      periods: [{ startedOn: "2026-01-01", archivedOn: "2026-12-02" }],
    });

    expect(buildHabitWeek([archived], previousWeek, today).habits).toHaveLength(
      1,
    );
  });

  it("hides a habit in the weeks before it existed", () => {
    const habit = aHabit({ startedOn: "2026-12-01" });

    expect(buildHabitWeek([habit], previousWeek, today).habits).toEqual([]);
  });

  it("orders the habits by their position", () => {
    const habits = [
      aHabit({ id: "second", position: 2 }),
      aHabit({ id: "first", position: 1 }),
    ];

    const week = buildHabitWeek(habits, currentWeek, today);

    expect(week.habits.map((row) => row.id)).toEqual(["first", "second"]);
  });
});
