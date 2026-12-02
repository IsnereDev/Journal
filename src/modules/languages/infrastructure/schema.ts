import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { habit } from "@/modules/habits/infrastructure/schema";
import { user } from "@/modules/identity/infrastructure/auth-schema";
import { auditColumns, primaryId } from "@/shared/db/columns";

export const languageCourse = pgTable(
  "language_course",
  {
    id: primaryId(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    language: text("language").notNull(),
    name: text("name").notNull(),
    restWeekdays: smallint("rest_weekdays")
      .array()
      .notNull()
      .default(sql`'{7}'::smallint[]`),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...auditColumns,
  },
  (table) => [
    index("language_course_user_idx").on(table.userId),
    check(
      "language_course_rest_weekdays_valid",
      sql`${table.restWeekdays} <@ array[1,2,3,4,5,6,7]::smallint[]`,
    ),
  ],
);

export const languageLesson = pgTable(
  "language_lesson",
  {
    id: primaryId(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => languageCourse.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    weekStart: date("week_start", { mode: "string" }).notNull(),
    position: integer("position").notNull().default(0),
    contentHtml: text("content_html").notNull(),
    contentHash: text("content_hash").notNull(),
    ...auditColumns,
  },
  (table) => [
    index("language_lesson_course_idx").on(table.courseId, table.weekStart),
  ],
);

export const languageStudySession = pgTable(
  "language_study_session",
  {
    id: primaryId(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => languageCourse.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => languageLesson.id, { onDelete: "cascade" }),
    studyDate: date("study_date", { mode: "string" }).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("language_study_session_course_idx").on(
      table.courseId,
      table.studyDate,
    ),
    unique("language_study_session_unique").on(
      table.courseId,
      table.lessonId,
      table.studyDate,
    ),
  ],
);

export const languageCourseHabitLink = pgTable("language_course_habit_link", {
  courseId: uuid("course_id")
    .primaryKey()
    .references(() => languageCourse.id, { onDelete: "cascade" }),
  habitId: uuid("habit_id")
    .notNull()
    .references(() => habit.id, { onDelete: "cascade" }),
});
