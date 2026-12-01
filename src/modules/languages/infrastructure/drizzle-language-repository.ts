import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { Database } from "@/shared/db/client";
import type { IsoDate, Weekday } from "@/shared/domain/local-date";
import type { Course, LanguageRepository } from "../application/ports";
import type { LessonSummary } from "../domain/lesson";
import {
  languageCourse,
  languageCourseHabitLink,
  languageLesson,
  languageStudySession,
} from "./schema";

const courseColumns = {
  id: languageCourse.id,
  name: languageCourse.name,
  language: languageCourse.language,
  restWeekdays: languageCourse.restWeekdays,
  archivedAt: languageCourse.archivedAt,
  linkedHabitId: languageCourseHabitLink.habitId,
};

type CourseRow = {
  id: string;
  name: string;
  language: string;
  restWeekdays: number[];
  archivedAt: Date | null;
  linkedHabitId: string | null;
};

function toCourse(row: CourseRow): Course {
  return {
    id: row.id,
    name: row.name,
    language: row.language,
    restWeekdays: row.restWeekdays as Weekday[],
    archived: row.archivedAt !== null,
    linkedHabitId: row.linkedHabitId,
  };
}

export function createDrizzleLanguageRepository(
  db: Database,
): LanguageRepository {
  const selectCourses = () =>
    db
      .select(courseColumns)
      .from(languageCourse)
      .leftJoin(
        languageCourseHabitLink,
        eq(languageCourseHabitLink.courseId, languageCourse.id),
      );

  return {
    async listCourses(userId) {
      const rows = await selectCourses()
        .where(eq(languageCourse.userId, userId))
        .orderBy(asc(languageCourse.createdAt));
      return rows.map(toCourse);
    },

    async findCourse(userId, courseId) {
      const [row] = await selectCourses().where(
        and(eq(languageCourse.id, courseId), eq(languageCourse.userId, userId)),
      );
      return row ? toCourse(row) : null;
    },

    async insertCourse(userId, course) {
      const [created] = await db
        .insert(languageCourse)
        .values({ userId, ...course })
        .returning({ id: languageCourse.id });
      if (!created) {
        throw new Error("No se pudo crear el curso");
      }
      return created.id;
    },

    async setCourseArchived(userId, courseId, archived) {
      await db
        .update(languageCourse)
        .set({ archivedAt: archived ? new Date() : null })
        .where(
          and(
            eq(languageCourse.id, courseId),
            eq(languageCourse.userId, userId),
          ),
        );
    },

    async setHabitLink(courseId, habitId) {
      if (habitId === null) {
        await db
          .delete(languageCourseHabitLink)
          .where(eq(languageCourseHabitLink.courseId, courseId));
        return;
      }
      await db
        .insert(languageCourseHabitLink)
        .values({ courseId, habitId })
        .onConflictDoUpdate({
          target: languageCourseHabitLink.courseId,
          set: { habitId },
        });
    },

    async listLessons(courseId) {
      const lessons = await db
        .select({
          id: languageLesson.id,
          title: languageLesson.title,
          weekStart: languageLesson.weekStart,
          position: languageLesson.position,
        })
        .from(languageLesson)
        .where(eq(languageLesson.courseId, courseId))
        .orderBy(asc(languageLesson.weekStart), asc(languageLesson.position));

      const ids = lessons.map((lesson) => lesson.id);
      const sessions =
        ids.length === 0
          ? []
          : await db
              .select({
                lessonId: languageStudySession.lessonId,
                studyDate: languageStudySession.studyDate,
              })
              .from(languageStudySession)
              .where(inArray(languageStudySession.lessonId, ids));

      return lessons.map(
        (lesson): LessonSummary => ({
          id: lesson.id,
          title: lesson.title,
          weekStart: lesson.weekStart as IsoDate,
          position: lesson.position,
          completedDates: sessions
            .filter((session) => session.lessonId === lesson.id)
            .map((session) => session.studyDate as IsoDate),
        }),
      );
    },

    async findLesson(userId, lessonId) {
      const [row] = await db
        .select({
          id: languageLesson.id,
          courseId: languageLesson.courseId,
          title: languageLesson.title,
          html: languageLesson.contentHtml,
        })
        .from(languageLesson)
        .innerJoin(
          languageCourse,
          eq(languageCourse.id, languageLesson.courseId),
        )
        .where(
          and(
            eq(languageLesson.id, lessonId),
            eq(languageCourse.userId, userId),
          ),
        );
      return row ?? null;
    },

    async hasLessonWithHash(courseId, hash) {
      const [row] = await db
        .select({ id: languageLesson.id })
        .from(languageLesson)
        .where(
          and(
            eq(languageLesson.courseId, courseId),
            eq(languageLesson.contentHash, hash),
          ),
        );
      return row !== undefined;
    },

    async insertLesson(courseId, lesson) {
      const [created] = await db
        .insert(languageLesson)
        .values({
          courseId,
          title: lesson.title,
          weekStart: lesson.weekStart,
          contentHtml: lesson.html,
          contentHash: lesson.hash,
          position: sql`(select coalesce(max(${languageLesson.position}), -1) + 1 from ${languageLesson} where ${languageLesson.courseId} = ${courseId} and ${languageLesson.weekStart} = ${lesson.weekStart})`,
        })
        .returning({ id: languageLesson.id });
      if (!created) {
        throw new Error("No se pudo guardar la clase");
      }
      return created.id;
    },

    async deleteLesson(lessonId) {
      await db.delete(languageLesson).where(eq(languageLesson.id, lessonId));
    },

    async listStudyDates(courseId) {
      const rows = await db
        .selectDistinct({ studyDate: languageStudySession.studyDate })
        .from(languageStudySession)
        .where(eq(languageStudySession.courseId, courseId))
        .orderBy(asc(languageStudySession.studyDate));
      return rows.map((row) => row.studyDate as IsoDate);
    },

    async insertStudySession(courseId, lessonId, date) {
      await db
        .insert(languageStudySession)
        .values({ courseId, lessonId, studyDate: date })
        .onConflictDoNothing();
    },
  };
}
