import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import {
  addDays,
  datesBetween,
  endOfMonth,
  isIsoDate,
  isoDate,
  isValidTimeZone,
  laterOf,
  monthOf,
  startOfMonth,
  startOfWeek,
  todayIn,
  weekdayOf,
  weekOf,
} from "./local-date";

describe("isoDate", () => {
  it("accepts a real calendar date", () => {
    expect(isoDate("2026-11-30")).toBe("2026-11-30");
  });

  it("rejects a date that does not exist", () => {
    expect(() => isoDate("2026-02-30")).toThrow();
  });

  it("rejects a malformed value", () => {
    expect(isIsoDate("30/11/2026")).toBe(false);
    expect(isIsoDate("2026-1-5")).toBe(false);
  });

  it("accepts February 29 only on leap years", () => {
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2026-02-29")).toBe(false);
  });
});

describe("addDays", () => {
  it("crosses a month boundary", () => {
    expect(addDays(isoDate("2026-11-30"), 1)).toBe("2026-12-01");
  });

  it("crosses a year boundary backwards", () => {
    expect(addDays(isoDate("2027-01-01"), -1)).toBe("2026-12-31");
  });
});

describe("weekdayOf", () => {
  it("numbers Monday as 1 and Sunday as 7", () => {
    expect(weekdayOf(isoDate("2026-11-30"))).toBe(1);
    expect(weekdayOf(isoDate("2026-12-06"))).toBe(7);
  });
});

describe("weekOf", () => {
  it("starts on Monday and ends on Sunday", () => {
    expect(weekOf(isoDate("2026-12-03"))).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
  });

  it("keeps a Sunday in the week that started six days earlier", () => {
    expect(startOfWeek(isoDate("2026-12-06"))).toBe("2026-11-30");
  });

  it("spans two years when the week crosses New Year", () => {
    const week = weekOf(isoDate("2027-01-01"));
    expect(week[0]).toBe("2026-12-28");
    expect(week[6]).toBe("2027-01-03");
  });
});

describe("datesBetween", () => {
  it("includes both ends", () => {
    expect(datesBetween(isoDate("2026-02-27"), isoDate("2026-03-01"))).toEqual([
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
    ]);
  });

  it("is empty when the range is inverted", () => {
    expect(datesBetween(isoDate("2026-03-02"), isoDate("2026-03-01"))).toEqual(
      [],
    );
  });
});

describe("laterOf", () => {
  it("returns the most recent of two dates", () => {
    const older = isoDate("2026-12-01");
    const newer = isoDate("2026-12-02");

    expect(laterOf(older, newer)).toBe(newer);
    expect(laterOf(newer, older)).toBe(newer);
  });
});

describe("month helpers", () => {
  it("finds the first and last day of a short month", () => {
    expect(startOfMonth("2026-02")).toBe("2026-02-01");
    expect(endOfMonth("2026-02")).toBe("2026-02-28");
  });

  it("finds the last day of February on a leap year", () => {
    expect(endOfMonth("2028-02")).toBe("2028-02-29");
  });

  it("extracts the month of a date", () => {
    expect(monthOf(isoDate("2026-11-30"))).toBe("2026-11");
  });
});

describe("todayIn", () => {
  const instant = Temporal.Instant.from("2026-12-01T03:30:00Z");

  it("is still the previous day west of UTC", () => {
    expect(todayIn("America/Bogota", instant)).toBe("2026-11-30");
  });

  it("is already the next day east of UTC", () => {
    expect(todayIn("Asia/Tokyo", instant)).toBe("2026-12-01");
  });
});

describe("isValidTimeZone", () => {
  it("accepts an IANA zone", () => {
    expect(isValidTimeZone("America/Caracas")).toBe(true);
  });

  it("rejects an unknown zone", () => {
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
    expect(isValidTimeZone("")).toBe(false);
  });
});
