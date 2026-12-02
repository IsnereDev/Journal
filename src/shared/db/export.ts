import { eq, inArray } from "drizzle-orm";
import type { Database } from "./client";
import {
  activity,
  activitySeries,
  activitySeriesSubtask,
  activitySubtask,
  habit,
  habitActivePeriod,
  habitEntry,
  habitSchedule,
  languageCourse,
  languageCourseHabitLink,
  languageLesson,
  languageStudySession,
} from "./schema";

const EXPORT_FORMAT_VERSION = 1;

function idsOf(rows: ReadonlyArray<{ id: string }>): string[] {
  return rows.map((row) => row.id);
}

export async function exportUserData(db: Database, userId: string) {
  const [habits, series, activities, courses] = await Promise.all([
    db.select().from(habit).where(eq(habit.userId, userId)),
    db.select().from(activitySeries).where(eq(activitySeries.userId, userId)),
    db.select().from(activity).where(eq(activity.userId, userId)),
    db.select().from(languageCourse).where(eq(languageCourse.userId, userId)),
  ]);

  const habitIds = idsOf(habits);
  const seriesIds = idsOf(series);
  const activityIds = idsOf(activities);
  const courseIds = idsOf(courses);

  const [
    habitActivePeriods,
    habitSchedules,
    habitEntries,
    seriesSubtasks,
    activitySubtasks,
    lessons,
    studySessions,
    courseHabitLinks,
  ] = await Promise.all([
    habitIds.length
      ? db
          .select()
          .from(habitActivePeriod)
          .where(inArray(habitActivePeriod.habitId, habitIds))
      : [],
    habitIds.length
      ? db
          .select()
          .from(habitSchedule)
          .where(inArray(habitSchedule.habitId, habitIds))
      : [],
    habitIds.length
      ? db
          .select()
          .from(habitEntry)
          .where(inArray(habitEntry.habitId, habitIds))
      : [],
    seriesIds.length
      ? db
          .select()
          .from(activitySeriesSubtask)
          .where(inArray(activitySeriesSubtask.seriesId, seriesIds))
      : [],
    activityIds.length
      ? db
          .select()
          .from(activitySubtask)
          .where(inArray(activitySubtask.activityId, activityIds))
      : [],
    courseIds.length
      ? db
          .select()
          .from(languageLesson)
          .where(inArray(languageLesson.courseId, courseIds))
      : [],
    courseIds.length
      ? db
          .select()
          .from(languageStudySession)
          .where(inArray(languageStudySession.courseId, courseIds))
      : [],
    courseIds.length
      ? db
          .select()
          .from(languageCourseHabitLink)
          .where(inArray(languageCourseHabitLink.courseId, courseIds))
      : [],
  ]);

  return {
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    habits: { habits, habitActivePeriods, habitSchedules, habitEntries },
    calendar: { series, seriesSubtasks, activities, activitySubtasks },
    languages: { courses, lessons, studySessions, courseHabitLinks },
  };
}

export type UserDataExport = Awaited<ReturnType<typeof exportUserData>>;
