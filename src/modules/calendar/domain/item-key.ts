import { type IsoDate, isIsoDate } from "@/shared/domain/local-date";
import { isUuid } from "@/shared/domain/uuid";

export type ItemRef =
  | { readonly kind: "activity"; readonly activityId: string }
  | {
      readonly kind: "occurrence";
      readonly seriesId: string;
      readonly date: IsoDate;
    };

export function activityKey(activityId: string): string {
  return `a:${activityId}`;
}

export function occurrenceKey(seriesId: string, date: IsoDate): string {
  return `s:${seriesId}:${date}`;
}

export function parseItemKey(key: string): ItemRef | null {
  const [prefix, id, date, ...rest] = key.split(":");
  if (!id || !isUuid(id) || rest.length > 0) {
    return null;
  }
  if (prefix === "a" && date === undefined) {
    return { kind: "activity", activityId: id };
  }
  if (prefix === "s" && date !== undefined && isIsoDate(date)) {
    return { kind: "occurrence", seriesId: id, date };
  }
  return null;
}
