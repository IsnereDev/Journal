import "server-only";
import { habits } from "@/modules/habits";
import { db } from "@/shared/db/client";
import { createLanguageUseCases } from "./application/use-cases";
import { createDrizzleLanguageRepository } from "./infrastructure/drizzle-language-repository";
import { createLinkedHabits } from "./infrastructure/habit-link-adapter";

export const languages = createLanguageUseCases(
  createDrizzleLanguageRepository(db),
  createLinkedHabits(habits),
);

export type { Course, LessonContent } from "./application/ports";
export type {
  CourseDashboard,
  LanguageError,
  LanguageUseCases,
} from "./application/use-cases";
export type { LessonSummary } from "./domain/lesson";
export type { Streak } from "./domain/streak";
