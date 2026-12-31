import { isoDate } from "@/shared/domain/local-date";
import type { Activity, Importance, Series } from "./activity";
import { type Recurrence, toRRule } from "./recurrence";

const ACTIVITY_ID = "00000000-0000-7000-8000-0000000000a1";
const SERIES_ID = "00000000-0000-7000-8000-0000000000b1";

type ActivityOverrides = {
  id?: string;
  title?: string;
  date?: string | null;
  startTime?: string | null;
  importance?: Importance | null;
  position?: number | null;
  completed?: boolean;
  seriesId?: string | null;
  occurrenceDate?: string | null;
  cancelled?: boolean;
  columnId?: string | null;
  notes?: string | null;
  createdAt?: string;
};

export function anActivity(overrides: ActivityOverrides = {}): Activity {
  const date = overrides.date === undefined ? "2026-12-02" : overrides.date;
  return {
    id: overrides.id ?? ACTIVITY_ID,
    calendar: "personal",
    title: overrides.title ?? "Arreglarme",
    icon: null,
    color: null,
    notes: overrides.notes ?? null,
    importance: overrides.importance ?? null,
    startTime: overrides.startTime ?? null,
    endTime: null,
    scheduledDate: date ? isoDate(date) : null,
    position: overrides.position ?? null,
    completed: overrides.completed ?? false,
    seriesId: overrides.seriesId ?? null,
    occurrenceDate: overrides.occurrenceDate
      ? isoDate(overrides.occurrenceDate)
      : null,
    cancelled: overrides.cancelled ?? false,
    columnId: overrides.columnId ?? null,
    createdAt: overrides.createdAt ?? "2026-11-01T10:00:00.000Z",
    subtasks: [],
  };
}

type SeriesOverrides = {
  id?: string;
  title?: string;
  recurrence?: Recurrence;
  startsOn?: string;
  endsOn?: string | null;
  startTime?: string | null;
  subtaskTitles?: string[];
  createdAt?: string;
};

export function aSeries(overrides: SeriesOverrides = {}): Series {
  return {
    id: overrides.id ?? SERIES_ID,
    calendar: "personal",
    title: overrides.title ?? "Boxeo",
    icon: null,
    color: null,
    notes: null,
    importance: null,
    startTime: overrides.startTime ?? null,
    endTime: null,
    rrule: toRRule(
      overrides.recurrence ?? {
        kind: "weekly",
        everyWeeks: 1,
        weekdays: [1, 3, 5],
      },
    ),
    startsOn: isoDate(overrides.startsOn ?? "2026-11-02"),
    endsOn: overrides.endsOn ? isoDate(overrides.endsOn) : null,
    createdAt: overrides.createdAt ?? "2026-11-01T09:00:00.000Z",
    subtaskTitles: overrides.subtaskTitles ?? [],
  };
}

export const FIXTURE_SERIES_ID = SERIES_ID;
export const FIXTURE_ACTIVITY_ID = ACTIVITY_ID;
