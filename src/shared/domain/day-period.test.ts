import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import { periodAtHour } from "./day-period";
import { periodIn } from "./local-date";

describe("periodAtHour", () => {
  it("is day from six in the morning", () => {
    expect(periodAtHour(6)).toBe("day");
    expect(periodAtHour(12)).toBe("day");
  });

  it("is still day one minute before eight at night", () => {
    expect(periodAtHour(19)).toBe("day");
  });

  it("is night from eight at night", () => {
    expect(periodAtHour(20)).toBe("night");
    expect(periodAtHour(23)).toBe("night");
  });

  it("is night after midnight until six", () => {
    expect(periodAtHour(0)).toBe("night");
    expect(periodAtHour(5)).toBe("night");
  });
});

describe("periodIn", () => {
  const instant = Temporal.Instant.from("2026-12-02T01:30:00Z");

  it("uses the clock of the given time zone", () => {
    expect(periodIn("America/Bogota", instant)).toBe("night");
    expect(periodIn("Asia/Tokyo", instant)).toBe("day");
  });
});
