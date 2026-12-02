import { describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import { aHabit } from "./habit.fixtures";
import {
  checkCanMark,
  normalizeName,
  normalizeWeekdays,
  planScheduleChange,
} from "./rules";

const today = isoDate("2026-12-02");

describe("checkCanMark", () => {
  it("allows marking today and correcting a past day", () => {
    expect(checkCanMark(aHabit(), today, today).ok).toBe(true);
    expect(checkCanMark(aHabit(), isoDate("2026-12-01"), today).ok).toBe(true);
  });

  it("rejects a future day", () => {
    const result = checkCanMark(aHabit(), isoDate("2026-12-03"), today);

    expect(result).toEqual({ ok: false, error: "future_date" });
  });

  it("rejects a day outside the habit frequency", () => {
    const habit = aHabit({ weekdays: [1] });

    expect(checkCanMark(habit, today, today)).toEqual({
      ok: false,
      error: "not_applicable",
    });
  });
});

describe("normalizeWeekdays", () => {
  it("sorts and removes duplicates", () => {
    expect(normalizeWeekdays([4, 1, 4, 2])).toEqual({
      ok: true,
      value: [1, 2, 4],
    });
  });

  it("rejects an empty selection and values outside the week", () => {
    expect(normalizeWeekdays([]).ok).toBe(false);
    expect(normalizeWeekdays([0, 3]).ok).toBe(false);
    expect(normalizeWeekdays([8]).ok).toBe(false);
    expect(normalizeWeekdays([1.5]).ok).toBe(false);
  });
});

describe("normalizeName", () => {
  it("trims the name", () => {
    expect(normalizeName("  Vitamina ")).toEqual({
      ok: true,
      value: "Vitamina",
    });
  });

  it("rejects a blank or too long name", () => {
    expect(normalizeName("   ").ok).toBe(false);
    expect(normalizeName("x".repeat(61)).ok).toBe(false);
  });
});

describe("planScheduleChange", () => {
  const since = (effectiveFrom: string) => ({
    weekdays: [1, 2, 3, 4, 5, 6, 7] as const,
    effectiveFrom: isoDate(effectiveFrom),
    replacedOn: null,
  });

  it("does nothing when the weekdays did not change", () => {
    expect(
      planScheduleChange(since("2026-11-01"), [1, 2, 3, 4, 5, 6, 7], today),
    ).toBe("none");
  });

  it("starts a new version so the past keeps its old frequency", () => {
    expect(planScheduleChange(since("2026-11-01"), [1, 3], today)).toBe(
      "start_new",
    );
  });

  it("replaces the version created today instead of stacking versions", () => {
    expect(planScheduleChange(since("2026-12-02"), [1, 3], today)).toBe(
      "replace_current",
    );
  });

  it("replaces a version that starts later than today on this device", () => {
    expect(planScheduleChange(since("2026-12-03"), [1, 3], today)).toBe(
      "replace_current",
    );
  });

  it("starts a new version when there is none", () => {
    expect(planScheduleChange(undefined, [1], today)).toBe("start_new");
  });
});
