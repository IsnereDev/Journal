import "server-only";
import { db } from "@/shared/db/client";
import { createHabitUseCases } from "./application/use-cases";
import { createDrizzleHabitRepository } from "./infrastructure/drizzle-habit-repository";

export const habits = createHabitUseCases(createDrizzleHabitRepository(db));

export type {
  HabitError,
  HabitInput,
  HabitSummary,
  HabitUseCases,
} from "./application/use-cases";
export type { Completion } from "./domain/completion";
export type {
  HabitReportRow,
  HabitStatus,
  MonthlyReport,
  YearlyReport,
} from "./domain/report";
export type {
  CellState,
  HabitWeek,
  HabitWeekCell,
  HabitWeekDay,
  HabitWeekRow,
} from "./domain/week";
