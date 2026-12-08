import { type IsoDate, startOfWeek } from "@/shared/domain/local-date";
import { err, ok, type Result } from "@/shared/domain/result";
import {
  type LessonError,
  type LessonSummary,
  lessonForToday,
  validateLesson,
} from "../domain/lesson";
import { computeStreak, type Streak } from "../domain/streak";
import type {
  Course,
  LanguageRepository,
  LessonContent,
  LinkedHabits,
} from "./ports";

export type LanguageError =
  | "not_found"
  | "invalid_name"
  | "habit_not_found"
  | "course_archived"
  | "active_course_exists"
  | "duplicate_lesson"
  | LessonError;

export type CourseDashboard = {
  readonly course: Course;
  readonly streak: Streak;
  readonly todayLesson: LessonSummary | null;
  readonly lessons: readonly LessonSummary[];
};

const NAME_MAX_LENGTH = 60;

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function newestFirst(a: LessonSummary, b: LessonSummary): number {
  return a.weekStart === b.weekStart
    ? a.position - b.position
    : b.weekStart.localeCompare(a.weekStart);
}

export function createLanguageUseCases(
  languages: LanguageRepository,
  habits: LinkedHabits,
) {
  function listCourses(userId: string): Promise<Course[]> {
    return languages.listCourses(userId);
  }

  async function hasActiveCourse(
    userId: string,
    except?: string,
  ): Promise<boolean> {
    const courses = await languages.listCourses(userId);
    return courses.some((course) => !course.archived && course.id !== except);
  }

  async function createCourse(
    userId: string,
    input: { name: string; language: string },
  ): Promise<Result<string, LanguageError>> {
    const name = input.name.trim();
    const language = input.language.trim().toLowerCase();
    if (name.length === 0 || name.length > NAME_MAX_LENGTH || !language) {
      return err("invalid_name");
    }
    if (await hasActiveCourse(userId)) {
      return err("active_course_exists");
    }
    return ok(await languages.insertCourse(userId, { name, language }));
  }

  async function getDashboard(
    userId: string,
    courseId: string,
    today: IsoDate,
  ): Promise<CourseDashboard | null> {
    const course = await languages.findCourse(userId, courseId);
    if (!course) {
      return null;
    }
    const [lessons, studyDates] = await Promise.all([
      languages.listLessons(courseId),
      languages.listStudyDates(courseId),
    ]);
    return {
      course,
      streak: computeStreak(studyDates, course.restWeekdays, today),
      todayLesson: lessonForToday(lessons, today),
      lessons: lessons.toSorted(newestFirst),
    };
  }

  async function addLesson(
    userId: string,
    courseId: string,
    input: { title: string; html: string; weekOf: IsoDate },
  ): Promise<Result<string, LanguageError>> {
    const lesson = validateLesson(input);
    if (!lesson.ok) {
      return lesson;
    }
    const course = await languages.findCourse(userId, courseId);
    if (!course) {
      return err("not_found");
    }
    const hash = await sha256(lesson.value.html);
    if (await languages.hasLessonWithHash(courseId, hash)) {
      return err("duplicate_lesson");
    }
    const lessonId = await languages.insertLesson(courseId, {
      title: lesson.value.title,
      html: lesson.value.html,
      weekStart: startOfWeek(input.weekOf),
      hash,
    });
    return ok(lessonId);
  }

  function getLesson(
    userId: string,
    lessonId: string,
  ): Promise<LessonContent | null> {
    return languages.findLesson(userId, lessonId);
  }

  async function deleteLesson(
    userId: string,
    lessonId: string,
  ): Promise<Result<void, LanguageError>> {
    const lesson = await languages.findLesson(userId, lessonId);
    if (!lesson) {
      return err("not_found");
    }
    await languages.deleteLesson(lessonId);
    return ok();
  }

  async function completeLesson(
    userId: string,
    lessonId: string,
    today: IsoDate,
  ): Promise<Result<void, LanguageError>> {
    const lesson = await languages.findLesson(userId, lessonId);
    if (!lesson) {
      return err("not_found");
    }
    const course = await languages.findCourse(userId, lesson.courseId);
    if (!course) {
      return err("not_found");
    }
    if (course.archived) {
      return err("course_archived");
    }
    await languages.insertStudySession(course.id, lessonId, today);
    if (course.linkedHabitId) {
      await habits.markDone(userId, course.linkedHabitId, today);
    }
    return ok();
  }

  async function linkHabit(
    userId: string,
    courseId: string,
    habitId: string | null,
  ): Promise<Result<void, LanguageError>> {
    const course = await languages.findCourse(userId, courseId);
    if (!course) {
      return err("not_found");
    }
    if (habitId && !(await habits.exists(userId, habitId))) {
      return err("habit_not_found");
    }
    await languages.setHabitLink(courseId, habitId);
    return ok();
  }

  async function archiveCourse(
    userId: string,
    courseId: string,
    today: IsoDate,
  ): Promise<Result<void, LanguageError>> {
    const course = await languages.findCourse(userId, courseId);
    if (!course) {
      return err("not_found");
    }
    await languages.setCourseArchived(userId, courseId, true);
    if (course.linkedHabitId) {
      await habits.archive(userId, course.linkedHabitId, today);
    }
    return ok();
  }

  async function reactivateCourse(
    userId: string,
    courseId: string,
    today: IsoDate,
  ): Promise<Result<void, LanguageError>> {
    const course = await languages.findCourse(userId, courseId);
    if (!course) {
      return err("not_found");
    }
    if (await hasActiveCourse(userId, courseId)) {
      return err("active_course_exists");
    }
    await languages.setCourseArchived(userId, courseId, false);
    if (course.linkedHabitId) {
      await habits.reactivate(userId, course.linkedHabitId, today);
    }
    return ok();
  }

  return {
    listCourses,
    createCourse,
    getDashboard,
    addLesson,
    getLesson,
    deleteLesson,
    completeLesson,
    linkHabit,
    archiveCourse,
    reactivateCourse,
  };
}

export type LanguageUseCases = ReturnType<typeof createLanguageUseCases>;
