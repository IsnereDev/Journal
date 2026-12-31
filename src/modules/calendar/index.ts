import "server-only";
import { db } from "@/shared/db/client";
import { createCalendarUseCases } from "./application/use-cases";
import { createDrizzleCalendarRepository } from "./infrastructure/drizzle-calendar-repository";

export const calendar = createCalendarUseCases(
  createDrizzleCalendarRepository(db),
);

export type {
  CalendarError,
  CalendarUseCases,
  DeleteScope,
  EditScope,
  ItemDetails,
  ItemEdit,
  NewActivityInput,
  Repeat,
  SeriesEnd,
} from "./application/use-cases";
export type { ActivityContent, Importance, Subtask } from "./domain/activity";
export type {
  ActivityColor,
  ActivityIcon,
  CalendarKind,
} from "./domain/activity-style";
export type {
  CalendarDay,
  CalendarItem,
  CalendarWeek,
} from "./domain/calendar-week";
export type { DayBoard, DayColumn } from "./domain/day-board";
export type { Recurrence } from "./domain/recurrence";
