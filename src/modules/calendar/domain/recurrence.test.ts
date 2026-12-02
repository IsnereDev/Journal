import { describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import {
  dateOfNthOccurrence,
  fromRRule,
  isOccurrence,
  LAST_DAY_OF_MONTH,
  normalizeRecurrence,
  occurrenceDates,
  type Recurrence,
  toRRule,
} from "./recurrence";

function seriesOf(
  recurrence: Recurrence,
  startsOn: string,
  endsOn: string | null = null,
) {
  return {
    rrule: toRRule(recurrence),
    startsOn: isoDate(startsOn),
    endsOn: endsOn ? isoDate(endsOn) : null,
  };
}

function occurrences(
  recurrence: Recurrence,
  startsOn: string,
  from: string,
  to: string,
  endsOn: string | null = null,
) {
  return occurrenceDates(
    seriesOf(recurrence, startsOn, endsOn),
    isoDate(from),
    isoDate(to),
  );
}

describe("weekly recurrence", () => {
  const boxing: Recurrence = {
    kind: "weekly",
    everyWeeks: 1,
    weekdays: [1, 3, 5],
  };

  it("repeats on each selected weekday", () => {
    expect(
      occurrences(boxing, "2026-11-30", "2026-11-30", "2026-12-06"),
    ).toEqual(["2026-11-30", "2026-12-02", "2026-12-04"]);
  });

  it("does not produce occurrences before the series starts", () => {
    expect(
      occurrences(boxing, "2026-12-02", "2026-11-30", "2026-12-06"),
    ).toEqual(["2026-12-02", "2026-12-04"]);
  });

  it("stops on the last day of the series", () => {
    expect(
      occurrences(
        boxing,
        "2026-11-30",
        "2026-11-30",
        "2026-12-06",
        "2026-12-02",
      ),
    ).toEqual(["2026-11-30", "2026-12-02"]);
  });

  it("keeps working in a week far from the start", () => {
    expect(
      occurrences(boxing, "2026-11-30", "2028-02-28", "2028-03-05"),
    ).toEqual(["2028-02-28", "2028-03-01", "2028-03-03"]);
  });
});

describe("biweekly recurrence", () => {
  const therapy: Recurrence = { kind: "weekly", everyWeeks: 2, weekdays: [1] };

  it("repeats every two weeks counted from the start", () => {
    expect(
      occurrences(therapy, "2026-11-30", "2026-11-30", "2026-12-31"),
    ).toEqual(["2026-11-30", "2026-12-14", "2026-12-28"]);
  });

  it("skips the weeks in between", () => {
    expect(
      occurrences(therapy, "2026-11-30", "2026-12-07", "2026-12-13"),
    ).toEqual([]);
  });

  it("supports two fixed days of the month", () => {
    const payday: Recurrence = { kind: "monthly", days: [1, 15] };

    expect(
      occurrences(payday, "2026-11-01", "2026-12-01", "2026-12-31"),
    ).toEqual(["2026-12-01", "2026-12-15"]);
  });
});

describe("monthly recurrence", () => {
  it("repeats on the same day of every month", () => {
    const card: Recurrence = { kind: "monthly", days: [5] };

    expect(occurrences(card, "2026-11-05", "2026-11-01", "2027-01-31")).toEqual(
      ["2026-11-05", "2026-12-05", "2027-01-05"],
    );
  });

  it("follows the last day of each month, including leap years", () => {
    const closing: Recurrence = { kind: "monthly", days: [LAST_DAY_OF_MONTH] };

    expect(
      occurrences(closing, "2028-01-01", "2028-01-01", "2028-04-30"),
    ).toEqual(["2028-01-31", "2028-02-29", "2028-03-31", "2028-04-30"]);
  });

  it("skips the months that do not have day 31", () => {
    const rule: Recurrence = { kind: "monthly", days: [31] };

    expect(occurrences(rule, "2026-01-01", "2026-01-01", "2026-04-30")).toEqual(
      ["2026-01-31", "2026-03-31"],
    );
  });
});

describe("yearly recurrence", () => {
  const birthday: Recurrence = { kind: "yearly", month: 3, day: 12 };

  it("repeats once a year", () => {
    expect(
      occurrences(birthday, "2026-01-01", "2026-01-01", "2028-12-31"),
    ).toEqual(["2026-03-12", "2027-03-12", "2028-03-12"]);
  });

  it("is absent from a week that does not contain the date", () => {
    expect(
      occurrences(birthday, "2026-01-01", "2026-03-13", "2026-03-20"),
    ).toEqual([]);
  });
});

describe("isOccurrence", () => {
  const boxing = seriesOf(
    { kind: "weekly", everyWeeks: 1, weekdays: [1, 3, 5] },
    "2026-11-30",
  );

  it("recognises a real occurrence and rejects any other day", () => {
    expect(isOccurrence(boxing, isoDate("2026-12-02"))).toBe(true);
    expect(isOccurrence(boxing, isoDate("2026-12-03"))).toBe(false);
  });
});

describe("dateOfNthOccurrence", () => {
  const rrule = toRRule({ kind: "weekly", everyWeeks: 1, weekdays: [1, 3, 5] });

  it("finds the date on which a series ends after N times", () => {
    expect(dateOfNthOccurrence(rrule, isoDate("2026-11-30"), 4)).toBe(
      "2026-12-07",
    );
  });

  it("has no date for an invalid count", () => {
    expect(dateOfNthOccurrence(rrule, isoDate("2026-11-30"), 0)).toBeNull();
  });
});

describe("rrule text", () => {
  const cases: Recurrence[] = [
    { kind: "weekly", everyWeeks: 1, weekdays: [1, 3, 5] },
    { kind: "weekly", everyWeeks: 2, weekdays: [7] },
    { kind: "monthly", days: [1, 15] },
    { kind: "monthly", days: [LAST_DAY_OF_MONTH] },
    { kind: "yearly", month: 3, day: 12 },
  ];

  it.each(cases)("round-trips %j through the RFC 5545 format", (recurrence) => {
    expect(fromRRule(toRRule(recurrence))).toEqual(recurrence);
  });

  it("writes the standard format", () => {
    expect(toRRule({ kind: "weekly", everyWeeks: 2, weekdays: [1] })).toBe(
      "FREQ=WEEKLY;INTERVAL=2;WKST=MO;BYDAY=MO",
    );
  });

  it("rejects a rule it does not support", () => {
    expect(() => fromRRule("FREQ=DAILY")).toThrow();
  });
});

describe("normalizeRecurrence", () => {
  it("sorts and deduplicates weekdays", () => {
    expect(
      normalizeRecurrence({
        kind: "weekly",
        everyWeeks: 1,
        weekdays: [5, 1, 5],
      }),
    ).toEqual({
      ok: true,
      value: { kind: "weekly", everyWeeks: 1, weekdays: [1, 5] },
    });
  });

  it("rejects impossible rules", () => {
    const invalid: Recurrence[] = [
      { kind: "weekly", everyWeeks: 1, weekdays: [] },
      { kind: "monthly", days: [] },
      { kind: "monthly", days: [1, 10, 20] },
      { kind: "monthly", days: [32] },
      { kind: "yearly", month: 13, day: 1 },
      { kind: "yearly", month: 1, day: 0 },
    ];

    for (const recurrence of invalid) {
      expect(normalizeRecurrence(recurrence).ok).toBe(false);
    }
  });

  it("accepts a valid monthly and yearly rule", () => {
    expect(normalizeRecurrence({ kind: "monthly", days: [15, 1] })).toEqual({
      ok: true,
      value: { kind: "monthly", days: [1, 15] },
    });
    expect(normalizeRecurrence({ kind: "yearly", month: 3, day: 12 }).ok).toBe(
      true,
    );
  });
});
