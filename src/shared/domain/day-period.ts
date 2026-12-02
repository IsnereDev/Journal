export type DayPeriod = "day" | "night";

export const NIGHT_STARTS_AT_HOUR = 20;
export const NIGHT_ENDS_AT_HOUR = 6;

export function periodAtHour(hour: number): DayPeriod {
  return hour >= NIGHT_STARTS_AT_HOUR || hour < NIGHT_ENDS_AT_HOUR
    ? "night"
    : "day";
}
