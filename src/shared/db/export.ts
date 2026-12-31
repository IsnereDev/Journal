import { eq, inArray } from "drizzle-orm";
import type { Database } from "./client";
import {
  activity,
  activityColumn,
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
  note,
  noteImage,
  noteItem,
  studySubject,
} from "./schema";

const EXPORT_FORMAT_VERSION = 5;

function idsOf(rows: ReadonlyArray<{ id: string }>): string[] {
  return rows.map((row) => row.id);
}

export async function exportUserData(db: Database, userId: string) {
  const [habits, series, activities, columns, courses, notes, subjects] =
    await Promise.all([
      db.select().from(habit).where(eq(habit.userId, userId)),
      db.select().from(activitySeries).where(eq(activitySeries.userId, userId)),
      db.select().from(activity).where(eq(activity.userId, userId)),
      db.select().from(activityColumn).where(eq(activityColumn.userId, userId)),
      db.select().from(languageCourse).where(eq(languageCourse.userId, userId)),
      db.select().from(note).where(eq(note.userId, userId)),
      db.select().from(studySubject).where(eq(studySubject.userId, userId)),
    ]);

  const habitIds = idsOf(habits);
  const seriesIds = idsOf(series);
  const activityIds = idsOf(activities);
  const courseIds = idsOf(courses);
  const noteIds = idsOf(notes);

  const [
    habitActivePeriods,
    habitSchedules,
    habitEntries,
    seriesSubtasks,
    activitySubtasks,
    lessons,
    studySessions,
    courseHabitLinks,
    noteImages,
    noteItems,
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
    noteIds.length
      ? db
          .select({
            id: noteImage.id,
            noteId: noteImage.noteId,
            position: noteImage.position,
            contentType: noteImage.contentType,
            byteSize: noteImage.byteSize,
            width: noteImage.width,
            height: noteImage.height,
            createdAt: noteImage.createdAt,
          })
          .from(noteImage)
          .where(inArray(noteImage.noteId, noteIds))
      : [],
    noteIds.length
      ? db.select().from(noteItem).where(inArray(noteItem.noteId, noteIds))
      : [],
  ]);

  return {
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    habits: { habits, habitActivePeriods, habitSchedules, habitEntries },
    calendar: {
      series,
      seriesSubtasks,
      activities,
      activitySubtasks,
      columns,
    },
    languages: { courses, lessons, studySessions, courseHabitLinks },
    notes: { notes, images: noteImages, items: noteItems },
    study: { subjects },
  };
}

export type UserDataExport = Awaited<ReturnType<typeof exportUserData>>;
