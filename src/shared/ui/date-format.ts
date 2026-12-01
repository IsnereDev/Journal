const LOCALE = "es";
const UTC = "UTC";

function asUtcDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function format(isoDate: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: UTC }).format(
    asUtcDate(isoDate),
  );
}

export const WEEKDAY_NAMES = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const;

export const WEEKDAY_INITIALS = ["L", "M", "X", "J", "V", "S", "D"] as const;

export function weekdayName(isoDate: string): string {
  return capitalize(format(isoDate, { weekday: "long" }));
}

export function shortWeekday(isoDate: string): string {
  return capitalize(format(isoDate, { weekday: "short" }).replace(".", ""));
}

export function dayNumber(isoDate: string): string {
  return format(isoDate, { day: "numeric" });
}

export function dayAndMonth(isoDate: string): string {
  return format(isoDate, { day: "numeric", month: "numeric" });
}

export function longDate(isoDate: string): string {
  return capitalize(
    format(isoDate, { weekday: "long", day: "numeric", month: "long" }),
  );
}

export function monthName(isoMonth: string): string {
  return capitalize(
    format(`${isoMonth}-01`, { month: "long", year: "numeric" }),
  );
}

export function shortMonthName(isoMonth: string): string {
  return capitalize(
    format(`${isoMonth}-01`, { month: "short" }).replace(".", ""),
  );
}

export function weekRangeLabel(firstDay: string, lastDay: string): string {
  const sameMonth = firstDay.slice(0, 7) === lastDay.slice(0, 7);
  const start = format(firstDay, {
    day: "numeric",
    ...(sameMonth ? {} : { month: "short" }),
  });
  const end = format(lastDay, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `${start} – ${end}`.replaceAll(".", "");
}

export function timeLabel(time: string): string {
  const [hours = "0", minutes = "00"] = time.split(":");
  const hour = Number(hours);
  const period = hour >= 12 ? "pm" : "am";
  const twelveHour = hour % 12 === 0 ? 12 : hour % 12;
  return minutes === "00"
    ? `${twelveHour} ${period}`
    : `${twelveHour}:${minutes} ${period}`;
}
