import { describe, expect, it } from "vitest";
import { datesBetween, isoDate } from "@/shared/domain/local-date";
import { aHabit } from "./habit.fixtures";
import { monthlyReport, statusOf, yearlyReport } from "./report";

const thresholds = { green: 80, yellow: 50 };
const today = isoDate("2026-12-15");

function everyDay(from: string, to: string): string[] {
  return datesBetween(isoDate(from), isoDate(to));
}

describe("statusOf", () => {
  it("classifies a habit with the traffic light thresholds", () => {
    expect(statusOf(80, thresholds)).toBe("good");
    expect(statusOf(79, thresholds)).toBe("regular");
    expect(statusOf(50, thresholds)).toBe("regular");
    expect(statusOf(49, thresholds)).toBe("attention");
  });
});

describe("monthlyReport", () => {
  it("orders the habits from best to worst", () => {
    const habits = [
      aHabit({
        id: "low",
        name: "Francés",
        startedOn: "2026-11-01",
        completed: ["2026-11-01"],
      }),
      aHabit({
        id: "high",
        name: "Vitamina",
        startedOn: "2026-11-01",
        completed: everyDay("2026-11-01", "2026-11-30"),
      }),
    ];

    const report = monthlyReport({
      habits,
      month: "2026-11",
      today,
      thresholds,
    });

    expect(report.habits.map((row) => row.id)).toEqual(["high", "low"]);
    expect(report.habits[0]?.status).toBe("good");
    expect(report.habits[1]?.status).toBe("attention");
  });

  it("does not penalise the days before a habit was created", () => {
    const habit = aHabit({
      startedOn: "2026-11-15",
      completed: everyDay("2026-11-15", "2026-11-30"),
    });

    const report = monthlyReport({
      habits: [habit],
      month: "2026-11",
      today,
      thresholds,
    });

    expect(report.habits[0]?.completion.percent).toBe(100);
  });

  it("compares each habit with the previous month", () => {
    const habit = aHabit({
      startedOn: "2026-10-01",
      completed: [
        ...everyDay("2026-10-01", "2026-10-15"),
        ...everyDay("2026-11-01", "2026-11-30"),
      ],
    });

    const [row] = monthlyReport({
      habits: [habit],
      month: "2026-11",
      today,
      thresholds,
    }).habits;

    expect(row?.previous.percent).toBe(48);
    expect(row?.delta).toBe(52);
  });

  it("has no comparison when the habit did not exist the month before", () => {
    const habit = aHabit({
      startedOn: "2026-11-01",
      completed: ["2026-11-01"],
    });

    const [row] = monthlyReport({
      habits: [habit],
      month: "2026-11",
      today,
      thresholds,
    }).habits;

    expect(row?.delta).toBeNull();
  });

  it("leaves out a habit that never applied that month", () => {
    const habit = aHabit({ startedOn: "2026-12-01" });

    const report = monthlyReport({
      habits: [habit],
      month: "2026-11",
      today,
      thresholds,
    });

    expect(report.habits).toEqual([]);
    expect(report.overall.percent).toBeNull();
  });

  it("builds one heat map entry per day of the month", () => {
    const habits = [
      aHabit({ id: "a", startedOn: "2026-11-01", completed: ["2026-11-03"] }),
      aHabit({ id: "b", startedOn: "2026-11-01" }),
    ];

    const report = monthlyReport({
      habits,
      month: "2026-11",
      today,
      thresholds,
    });

    expect(report.days).toHaveLength(30);
    expect(report.days[2]?.completion.percent).toBe(50);
  });

  it("stops the heat map at today for the month in progress", () => {
    const report = monthlyReport({
      habits: [aHabit()],
      month: "2026-12",
      today,
      thresholds,
    });

    expect(report.days).toHaveLength(15);
  });

  it("finds the best and the worst day of the week", () => {
    const sundays = ["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22"];
    const habit = aHabit({
      startedOn: "2026-11-01",
      completed: everyDay("2026-11-01", "2026-11-30").filter(
        (date) => !sundays.includes(date) && date !== "2026-11-29",
      ),
    });

    const report = monthlyReport({
      habits: [habit],
      month: "2026-11",
      today,
      thresholds,
    });

    expect(report.worstWeekday).toBe(7);
    expect(report.bestWeekday).toBe(1);
  });

  it("reports the best streak of the month", () => {
    const habit = aHabit({
      startedOn: "2026-11-01",
      completed: everyDay("2026-11-10", "2026-11-14"),
    });

    const [row] = monthlyReport({
      habits: [habit],
      month: "2026-11",
      today,
      thresholds,
    }).habits;

    expect(row?.bestStreak).toBe(5);
  });

  it("sums every habit into the overall completion", () => {
    const habits = [
      aHabit({
        id: "a",
        startedOn: "2026-11-01",
        completed: everyDay("2026-11-01", "2026-11-30"),
      }),
      aHabit({ id: "b", startedOn: "2026-11-01" }),
    ];

    const report = monthlyReport({
      habits,
      month: "2026-11",
      today,
      thresholds,
    });

    expect(report.overall).toEqual({ done: 30, applicable: 60, percent: 50 });
  });
});

describe("yearlyReport", () => {
  it("gives twelve months for each habit", () => {
    const habit = aHabit({
      startedOn: "2026-11-01",
      completed: everyDay("2026-11-01", "2026-11-30"),
    });

    const report = yearlyReport({ habits: [habit], year: 2026, today });

    expect(report.habits[0]?.months).toHaveLength(12);
    expect(report.habits[0]?.months[9]?.percent).toBeNull();
    expect(report.habits[0]?.months[10]?.percent).toBe(100);
    expect(report.months[10]?.percent).toBe(100);
  });

  it("leaves out a habit with no activity that year", () => {
    const habit = aHabit({ startedOn: "2027-01-01" });

    expect(yearlyReport({ habits: [habit], year: 2026, today }).habits).toEqual(
      [],
    );
  });
});
