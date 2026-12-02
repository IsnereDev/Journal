import { Temporal } from "temporal-polyfill";
import { type DayPeriod, periodAtHour } from "./day-period";

export type IsoDate = string & { readonly __brand: "IsoDate" };
export type IsoMonth = string;
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const ALL_WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAYS_IN_WEEK = 7;

export function isIsoDate(value: string): value is IsoDate {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  try {
    Temporal.PlainDate.from(value, { overflow: "reject" });
    return true;
  } catch {
    return false;
  }
}

export function isoDate(value: string): IsoDate {
  if (!isIsoDate(value)) {
    throw new RangeError(`Fecha inválida: ${value}`);
  }
  return value;
}

function toPlain(date: IsoDate): Temporal.PlainDate {
  return Temporal.PlainDate.from(date);
}

function fromPlain(date: Temporal.PlainDate): IsoDate {
  return date.toString() as IsoDate;
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromPlain(toPlain(date).add({ days }));
}

export function weekdayOf(date: IsoDate): Weekday {
  return toPlain(date).dayOfWeek as Weekday;
}

export function startOfWeek(date: IsoDate): IsoDate {
  return addDays(date, 1 - weekdayOf(date));
}

export function weekOf(date: IsoDate): IsoDate[] {
  const monday = startOfWeek(date);
  return Array.from({ length: DAYS_IN_WEEK }, (_, offset) =>
    addDays(monday, offset),
  );
}

export function datesBetween(from: IsoDate, to: IsoDate): IsoDate[] {
  const dates: IsoDate[] = [];
  for (let current = from; current <= to; current = addDays(current, 1)) {
    dates.push(current);
  }
  return dates;
}

export function laterOf(first: IsoDate, second: IsoDate): IsoDate {
  return first > second ? first : second;
}

export function monthOf(date: IsoDate): IsoMonth {
  return date.slice(0, 7);
}

export function startOfMonth(month: IsoMonth): IsoDate {
  return isoDate(`${month}-01`);
}

export function endOfMonth(month: IsoMonth): IsoDate {
  const first = toPlain(startOfMonth(month));
  return fromPlain(first.with({ day: first.daysInMonth }));
}

export function addMonths(month: IsoMonth, months: number): IsoMonth {
  return Temporal.PlainYearMonth.from(month).add({ months }).toString();
}

export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone) {
    return false;
  }
  try {
    Temporal.Now.plainDateISO(timeZone);
    return true;
  } catch {
    return false;
  }
}

export function todayIn(
  timeZone: string,
  now: Temporal.Instant = Temporal.Now.instant(),
): IsoDate {
  return fromPlain(now.toZonedDateTimeISO(timeZone).toPlainDate());
}

export function periodIn(
  timeZone: string,
  now: Temporal.Instant = Temporal.Now.instant(),
): DayPeriod {
  return periodAtHour(now.toZonedDateTimeISO(timeZone).hour);
}
