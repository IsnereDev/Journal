import { describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import { appliesOn, currentSchedule, isActiveOn, isArchived } from "./habit";
import { aHabit } from "./habit.fixtures";

describe("isActiveOn", () => {
  it("is not active before the habit existed", () => {
    const habit = aHabit({ startedOn: "2026-11-15" });

    expect(isActiveOn(habit, isoDate("2026-11-14"))).toBe(false);
    expect(isActiveOn(habit, isoDate("2026-11-15"))).toBe(true);
  });

  it("stops being active on the day it was archived", () => {
    const habit = aHabit({
      periods: [{ startedOn: "2026-11-01", archivedOn: "2026-11-10" }],
    });

    expect(isActiveOn(habit, isoDate("2026-11-09"))).toBe(true);
    expect(isActiveOn(habit, isoDate("2026-11-10"))).toBe(false);
  });

  it("ignores the gap between archiving and reactivating", () => {
    const habit = aHabit({
      periods: [
        { startedOn: "2026-10-01", archivedOn: "2026-10-10" },
        { startedOn: "2026-11-01", archivedOn: null },
      ],
    });

    expect(isActiveOn(habit, isoDate("2026-10-20"))).toBe(false);
    expect(isActiveOn(habit, isoDate("2026-11-02"))).toBe(true);
  });
});

describe("appliesOn", () => {
  it("applies every day for a daily habit", () => {
    const habit = aHabit();

    expect(appliesOn(habit, isoDate("2026-12-06"))).toBe(true);
  });

  it("applies only on its fixed weekdays", () => {
    const habit = aHabit({ weekdays: [1, 2, 4] });

    expect(appliesOn(habit, isoDate("2026-11-30"))).toBe(true);
    expect(appliesOn(habit, isoDate("2026-12-02"))).toBe(false);
    expect(appliesOn(habit, isoDate("2026-12-03"))).toBe(true);
  });

  it("uses the schedule that was in force on each date", () => {
    const habit = aHabit({
      startedOn: "2026-11-01",
      schedules: [
        {
          weekdays: [1, 2, 3, 4, 5, 6, 7],
          effectiveFrom: "2026-11-01",
          replacedOn: "2026-11-16",
        },
        { weekdays: [1], effectiveFrom: "2026-11-16", replacedOn: null },
      ],
    });

    expect(appliesOn(habit, isoDate("2026-11-10"))).toBe(true);
    expect(appliesOn(habit, isoDate("2026-11-17"))).toBe(false);
    expect(appliesOn(habit, isoDate("2026-11-23"))).toBe(true);
  });

  it("never applies while archived", () => {
    const habit = aHabit({
      periods: [{ startedOn: "2026-11-01", archivedOn: "2026-11-10" }],
    });

    expect(appliesOn(habit, isoDate("2026-11-12"))).toBe(false);
  });
});

describe("isArchived", () => {
  it("is archived when no period is open", () => {
    const habit = aHabit({
      periods: [{ startedOn: "2026-11-01", archivedOn: "2026-11-10" }],
    });

    expect(isArchived(habit)).toBe(true);
  });

  it("is not archived after being reactivated", () => {
    const habit = aHabit({
      periods: [
        { startedOn: "2026-10-01", archivedOn: "2026-10-10" },
        { startedOn: "2026-11-01", archivedOn: null },
      ],
    });

    expect(isArchived(habit)).toBe(false);
  });
});

describe("currentSchedule", () => {
  it("returns the schedule that has not been replaced", () => {
    const habit = aHabit({
      schedules: [
        {
          weekdays: [1, 2, 3, 4, 5, 6, 7],
          effectiveFrom: "2026-11-01",
          replacedOn: "2026-11-16",
        },
        { weekdays: [1, 3], effectiveFrom: "2026-11-16", replacedOn: null },
      ],
    });

    expect(currentSchedule(habit)?.weekdays).toEqual([1, 3]);
  });
});
