import { RRuleTemporal } from "rrule-temporal";
import { Temporal } from "temporal-polyfill";
import {
  type IsoDate,
  laterOf,
  type Weekday,
} from "@/shared/domain/local-date";
import { err, ok, type Result } from "@/shared/domain/result";

export type Recurrence =
  | {
      readonly kind: "weekly";
      readonly everyWeeks: 1 | 2;
      readonly weekdays: readonly Weekday[];
    }
  | { readonly kind: "monthly"; readonly days: readonly number[] }
  | { readonly kind: "yearly"; readonly month: number; readonly day: number };

export type RecurrenceError = "invalid_recurrence";

export const LAST_DAY_OF_MONTH = -1;

const WEEKDAY_CODES = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"] as const;
const UTC = "UTC";
const LEAP_YEAR = 2024;

function isWeekday(value: number): value is Weekday {
  return Number.isInteger(value) && value >= 1 && value <= 7;
}

function isMonthDay(value: number): boolean {
  return (
    Number.isInteger(value) &&
    (value === LAST_DAY_OF_MONTH || (value >= 1 && value <= 31))
  );
}

function isRealYearlyDate(month: number, day: number): boolean {
  if (!Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  try {
    Temporal.PlainDate.from(
      { year: LEAP_YEAR, month, day },
      { overflow: "reject" },
    );
    return true;
  } catch {
    return false;
  }
}

function sortedUnique(values: readonly number[]): number[] {
  return [...new Set(values)].toSorted((a, b) => a - b);
}

export function normalizeRecurrence(
  recurrence: Recurrence,
): Result<Recurrence, RecurrenceError> {
  if (recurrence.kind === "weekly") {
    const weekdays = sortedUnique(recurrence.weekdays);
    const validInterval =
      recurrence.everyWeeks === 1 || recurrence.everyWeeks === 2;
    if (weekdays.length === 0 || !weekdays.every(isWeekday) || !validInterval) {
      return err("invalid_recurrence");
    }
    return ok({ ...recurrence, weekdays: weekdays as Weekday[] });
  }
  if (recurrence.kind === "monthly") {
    const days = sortedUnique(recurrence.days);
    if (days.length === 0 || days.length > 2 || !days.every(isMonthDay)) {
      return err("invalid_recurrence");
    }
    return ok({ ...recurrence, days });
  }
  const { month, day } = recurrence;
  return isRealYearlyDate(month, day)
    ? ok(recurrence)
    : err("invalid_recurrence");
}

export function toRRule(recurrence: Recurrence): string {
  if (recurrence.kind === "weekly") {
    const days = recurrence.weekdays
      .map((weekday) => WEEKDAY_CODES[weekday - 1])
      .join(",");
    return `FREQ=WEEKLY;INTERVAL=${recurrence.everyWeeks};WKST=MO;BYDAY=${days}`;
  }
  if (recurrence.kind === "monthly") {
    return `FREQ=MONTHLY;BYMONTHDAY=${recurrence.days.join(",")}`;
  }
  return `FREQ=YEARLY;BYMONTH=${recurrence.month};BYMONTHDAY=${recurrence.day}`;
}

function parseParts(rrule: string): Map<string, string> {
  const parts = new Map<string, string>();
  for (const part of rrule.replace(/^RRULE:/, "").split(";")) {
    const [key, value] = part.split("=");
    if (key && value) {
      parts.set(key, value);
    }
  }
  return parts;
}

function numbersOf(value: string | undefined): number[] {
  return (value ?? "").split(",").filter(Boolean).map(Number);
}

export function fromRRule(rrule: string): Recurrence {
  const parts = parseParts(rrule);
  const frequency = parts.get("FREQ");

  if (frequency === "WEEKLY") {
    const weekdays = (parts.get("BYDAY") ?? "")
      .split(",")
      .map((code) => WEEKDAY_CODES.indexOf(code as never) + 1)
      .filter(isWeekday);
    return {
      kind: "weekly",
      everyWeeks: parts.get("INTERVAL") === "2" ? 2 : 1,
      weekdays,
    };
  }
  if (frequency === "MONTHLY") {
    return { kind: "monthly", days: numbersOf(parts.get("BYMONTHDAY")) };
  }
  if (frequency === "YEARLY") {
    return {
      kind: "yearly",
      month: numbersOf(parts.get("BYMONTH"))[0] ?? 1,
      day: numbersOf(parts.get("BYMONTHDAY"))[0] ?? 1,
    };
  }
  throw new RangeError(`Regla de repetición no soportada: ${rrule}`);
}

function atMidnightUtc(date: IsoDate): Temporal.ZonedDateTime {
  return Temporal.PlainDate.from(date).toZonedDateTime(UTC);
}

function ruleFor(rrule: string, startsOn: IsoDate): RRuleTemporal {
  return new RRuleTemporal({
    rruleString: rrule,
    dtstart: atMidnightUtc(startsOn),
    temporal: Temporal,
  });
}

function earlier(a: IsoDate, b: IsoDate): IsoDate {
  return a < b ? a : b;
}

export function occurrenceDates(
  series: {
    readonly rrule: string;
    readonly startsOn: IsoDate;
    readonly endsOn: IsoDate | null;
  },
  from: IsoDate,
  to: IsoDate,
): IsoDate[] {
  const windowStart = laterOf(from, series.startsOn);
  const windowEnd = series.endsOn ? earlier(to, series.endsOn) : to;
  if (windowStart > windowEnd) {
    return [];
  }
  try {
    return ruleFor(series.rrule, series.startsOn)
      .between(atMidnightUtc(windowStart), atMidnightUtc(windowEnd), true)
      .map((occurrence) => occurrence.toPlainDate().toString() as IsoDate);
  } catch {
    return [];
  }
}

export function isOccurrence(
  series: {
    readonly rrule: string;
    readonly startsOn: IsoDate;
    readonly endsOn: IsoDate | null;
  },
  date: IsoDate,
): boolean {
  return occurrenceDates(series, date, date).length === 1;
}

export function dateOfNthOccurrence(
  rrule: string,
  startsOn: IsoDate,
  count: number,
): IsoDate | null {
  if (!Number.isInteger(count) || count < 1) {
    return null;
  }
  try {
    const occurrences = ruleFor(rrule, startsOn).all(
      (_, index) => index < count,
    );
    const last = occurrences.at(count - 1);
    return last ? (last.toPlainDate().toString() as IsoDate) : null;
  } catch {
    return null;
  }
}
