import { describe, expect, it } from "vitest";
import { isoDate, type Weekday } from "@/shared/domain/local-date";
import { computeStreak } from "./streak";

const sundayRest: Weekday[] = [7];

function streak(dates: string[], today: string, rest = sundayRest) {
  return computeStreak(dates.map(isoDate), rest, isoDate(today));
}

describe("computeStreak", () => {
  it("is zero before the first study day", () => {
    expect(streak([], "2026-12-02")).toEqual({
      current: 0,
      best: 0,
      studiedToday: false,
    });
  });

  it("grows with each consecutive day studied", () => {
    const result = streak(
      ["2026-11-30", "2026-12-01", "2026-12-02"],
      "2026-12-02",
    );

    expect(result).toEqual({ current: 3, best: 3, studiedToday: true });
  });

  it("is not broken yet when today has not been studied", () => {
    const result = streak(["2026-11-30", "2026-12-01"], "2026-12-02");

    expect(result).toEqual({ current: 2, best: 2, studiedToday: false });
  });

  it("resets after a full day from Monday to Saturday without studying", () => {
    const result = streak(["2026-11-30", "2026-12-02"], "2026-12-02");

    expect(result.current).toBe(1);
  });

  it("is lost once a missed day is in the past", () => {
    const result = streak(["2026-11-30"], "2026-12-02");

    expect(result).toEqual({ current: 0, best: 1, studiedToday: false });
  });

  it("is not broken by a Sunday without studying", () => {
    const result = streak(
      ["2026-12-04", "2026-12-05", "2026-12-07"],
      "2026-12-07",
    );

    expect(result.current).toBe(3);
  });

  it("does not grow by studying on a Sunday", () => {
    const result = streak(
      ["2026-12-05", "2026-12-06", "2026-12-07"],
      "2026-12-07",
    );

    expect(result.current).toBe(2);
  });

  it("reports studying today even when today is a rest day", () => {
    const result = streak(["2026-12-05", "2026-12-06"], "2026-12-06");

    expect(result).toEqual({ current: 1, best: 1, studiedToday: true });
  });

  it("keeps the best streak after the current one resets", () => {
    const result = streak(
      [
        "2026-11-16",
        "2026-11-17",
        "2026-11-18",
        "2026-11-19",
        "2026-12-01",
        "2026-12-02",
      ],
      "2026-12-02",
    );

    expect(result).toEqual({ current: 2, best: 4, studiedToday: true });
  });

  it("counts a day once even with several sessions", () => {
    const result = streak(["2026-12-02", "2026-12-02"], "2026-12-02");

    expect(result.current).toBe(1);
  });

  it("counts every day when the course has no rest days", () => {
    const result = streak(
      ["2026-12-05", "2026-12-06", "2026-12-07"],
      "2026-12-07",
      [],
    );

    expect(result.current).toBe(3);
  });

  it("ignores sessions dated in the future", () => {
    const result = streak(["2026-12-02", "2026-12-03"], "2026-12-02");

    expect(result.current).toBe(1);
  });

  it("survives a week that crosses the end of the year", () => {
    const result = streak(
      ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-04"],
      "2027-01-04",
    );

    expect(result.current).toBe(5);
  });
});
