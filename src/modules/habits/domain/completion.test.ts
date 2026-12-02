import { describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import { dayCompletion, habitCompletion, longestStreak } from "./completion";
import { aHabit } from "./habit.fixtures";

const today = isoDate("2026-11-30");

describe("dayCompletion", () => {
  it("divides completed habits by the habits that applied that day", () => {
    const habits = [
      aHabit({ id: "a", completed: ["2026-11-30"] }),
      aHabit({ id: "b", completed: ["2026-11-30"] }),
      aHabit({ id: "c" }),
      aHabit({ id: "d" }),
      aHabit({ id: "e", completed: ["2026-11-30"] }),
    ];

    expect(dayCompletion(habits, today)).toEqual({
      done: 3,
      applicable: 5,
      percent: 60,
    });
  });

  it("leaves out habits whose fixed weekdays exclude that day", () => {
    const habits = [
      aHabit({ id: "a", completed: ["2026-12-02"] }),
      aHabit({ id: "b", weekdays: [1, 2, 4] }),
    ];

    expect(dayCompletion(habits, isoDate("2026-12-02")).percent).toBe(100);
  });

  it("has no percentage when no habit applied", () => {
    expect(dayCompletion([], today).percent).toBeNull();
  });
});

describe("habitCompletion", () => {
  it("does not count the days before the habit was created", () => {
    const habit = aHabit({
      startedOn: "2026-11-15",
      completed: ["2026-11-15", "2026-11-16"],
    });

    const completion = habitCompletion(
      habit,
      isoDate("2026-11-01"),
      isoDate("2026-11-18"),
      today,
    );

    expect(completion).toEqual({ done: 2, applicable: 4, percent: 50 });
  });

  it("counts a past day without a mark as not done", () => {
    const habit = aHabit({ completed: ["2026-11-02"] });

    const completion = habitCompletion(
      habit,
      isoDate("2026-11-02"),
      isoDate("2026-11-03"),
      today,
    );

    expect(completion.percent).toBe(50);
  });

  it("does not count the archived gap as missed days", () => {
    const habit = aHabit({
      periods: [
        { startedOn: "2026-11-01", archivedOn: "2026-11-03" },
        { startedOn: "2026-11-10", archivedOn: null },
      ],
      completed: ["2026-11-01", "2026-11-02", "2026-11-10"],
    });

    const completion = habitCompletion(
      habit,
      isoDate("2026-11-01"),
      isoDate("2026-11-10"),
      today,
    );

    expect(completion).toEqual({ done: 3, applicable: 3, percent: 100 });
  });

  it("ignores future days", () => {
    const habit = aHabit({ completed: ["2026-11-29"] });

    const completion = habitCompletion(
      habit,
      isoDate("2026-11-29"),
      isoDate("2026-12-05"),
      today,
    );

    expect(completion).toEqual({ done: 1, applicable: 1, percent: 100 });
  });

  it("counts today only once it has been completed", () => {
    const pending = aHabit({ completed: ["2026-11-29"] });
    const done = aHabit({ completed: ["2026-11-29", "2026-11-30"] });
    const from = isoDate("2026-11-29");

    expect(habitCompletion(pending, from, today, today).applicable).toBe(1);
    expect(habitCompletion(done, from, today, today).applicable).toBe(2);
  });

  it("uses the frequency that was in force on each date", () => {
    const habit = aHabit({
      startedOn: "2026-11-02",
      schedules: [
        {
          weekdays: [1, 2, 3, 4, 5, 6, 7],
          effectiveFrom: "2026-11-02",
          replacedOn: "2026-11-09",
        },
        { weekdays: [1], effectiveFrom: "2026-11-09", replacedOn: null },
      ],
      completed: ["2026-11-09"],
    });

    const completion = habitCompletion(
      habit,
      isoDate("2026-11-02"),
      isoDate("2026-11-15"),
      today,
    );

    expect(completion).toEqual({ done: 1, applicable: 8, percent: 13 });
  });
});

describe("longestStreak", () => {
  it("finds the longest run of consecutive completed days", () => {
    const habit = aHabit({
      completed: [
        "2026-11-02",
        "2026-11-03",
        "2026-11-05",
        "2026-11-06",
        "2026-11-07",
      ],
    });

    expect(
      longestStreak(habit, isoDate("2026-11-01"), isoDate("2026-11-10"), today),
    ).toBe(3);
  });

  it("does not break on days that are not part of the frequency", () => {
    const habit = aHabit({
      weekdays: [1, 3, 5],
      completed: ["2026-11-02", "2026-11-04", "2026-11-06", "2026-11-09"],
    });

    expect(
      longestStreak(habit, isoDate("2026-11-01"), isoDate("2026-11-10"), today),
    ).toBe(4);
  });

  it("is zero when nothing was completed", () => {
    expect(
      longestStreak(
        aHabit(),
        isoDate("2026-11-01"),
        isoDate("2026-11-10"),
        today,
      ),
    ).toBe(0);
  });
});
