import type { IsoDate, Weekday } from "@/shared/domain/local-date";
import type { LessonSummary } from "../domain/lesson";

export type Course = {
  readonly id: string;
  readonly name: string;
  readonly language: string;
  readonly restWeekdays: readonly Weekday[];
  readonly archived: boolean;
  readonly linkedHabitId: string | null;
};

export type LessonContent = {
  readonly id: string;
  readonly courseId: string;
  readonly title: string;
  readonly html: string;
};

export type NewLesson = {
  readonly title: string;
  readonly weekStart: IsoDate;
  readonly html: string;
  readonly hash: string;
};

export interface LanguageRepository {
  listCourses(userId: string): Promise<Course[]>;
  findCourse(userId: string, courseId: string): Promise<Course | null>;
  insertCourse(
    userId: string,
    course: { name: string; language: string },
  ): Promise<string>;
  setCourseArchived(
    userId: string,
    courseId: string,
    archived: boolean,
  ): Promise<void>;
  setHabitLink(courseId: string, habitId: string | null): Promise<void>;
  listLessons(courseId: string): Promise<LessonSummary[]>;
  findLesson(userId: string, lessonId: string): Promise<LessonContent | null>;
  hasLessonWithHash(courseId: string, hash: string): Promise<boolean>;
  insertLesson(courseId: string, lesson: NewLesson): Promise<string>;
  deleteLesson(lessonId: string): Promise<void>;
  listStudyDates(courseId: string): Promise<IsoDate[]>;
  insertStudySession(
    courseId: string,
    lessonId: string,
    date: IsoDate,
  ): Promise<void>;
}

export interface LinkedHabits {
  exists(userId: string, habitId: string): Promise<boolean>;
  markDone(userId: string, habitId: string, date: IsoDate): Promise<void>;
  archive(userId: string, habitId: string, date: IsoDate): Promise<void>;
  reactivate(userId: string, habitId: string, date: IsoDate): Promise<void>;
}
