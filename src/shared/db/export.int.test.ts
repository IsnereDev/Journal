import { describe, expect, it } from "vitest";
import { createCalendarUseCases } from "@/modules/calendar/application/use-cases";
import { createDrizzleCalendarRepository } from "@/modules/calendar/infrastructure/drizzle-calendar-repository";
import { createHabitUseCases } from "@/modules/habits/application/use-cases";
import { createDrizzleHabitRepository } from "@/modules/habits/infrastructure/drizzle-habit-repository";
import { createLanguageUseCases } from "@/modules/languages/application/use-cases";
import { createDrizzleLanguageRepository } from "@/modules/languages/infrastructure/drizzle-language-repository";
import { createLinkedHabits } from "@/modules/languages/infrastructure/habit-link-adapter";
import { createDrizzleNoteRepository } from "@/modules/notes/infrastructure/drizzle-note-repository";
import { isoDate } from "@/shared/domain/local-date";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../tests/integration/database";
import { exportUserData } from "./export";

const db = connectTestDatabase();
const habits = createHabitUseCases(createDrizzleHabitRepository(db));
const calendar = createCalendarUseCases(createDrizzleCalendarRepository(db));
const languages = createLanguageUseCases(
  createDrizzleLanguageRepository(db),
  createLinkedHabits(habits),
);
const noteRepository = createDrizzleNoteRepository(db);
const today = isoDate("2026-12-02");

async function fillAccount(userId: string) {
  const habit = await habits.createHabit(
    userId,
    { name: "Vitamina", icon: null, color: null, weekdays: [1, 2, 3] },
    today,
  );
  if (!habit.ok) {
    throw new Error(habit.error);
  }
  await habits.setCompletion(
    userId,
    { habitId: habit.value, date: today, completed: true },
    today,
  );
  const content = {
    title: "Boxeo",
    icon: null,
    color: null,
    notes: "Llevar vendas",
    importance: "important" as const,
    startTime: "18:00",
    endTime: null,
  };
  await calendar.createActivity(userId, "personal", {
    content,
    date: today,
    subtasks: ["Guantes"],
    repeat: {
      recurrence: { kind: "weekly", everyWeeks: 1, weekdays: [3] },
      end: { kind: "never" },
    },
  });
  await calendar.createActivity(userId, "personal", {
    content: { ...content, title: "Mercado" },
    date: today,
    subtasks: ["Frutas"],
    repeat: null,
  });
  await calendar.getDay(userId, "work", today, today);
  const course = await languages.createCourse(userId, {
    name: "Inglés",
    language: "en",
  });
  if (!course.ok) {
    throw new Error(course.error);
  }
  await languages.linkHabit(userId, course.value, habit.value);
  const lesson = await languages.addLesson(userId, course.value, {
    title: "Week 1",
    html: "<p>Hello</p>",
    weekOf: today,
  });
  if (!lesson.ok) {
    throw new Error(lesson.error);
  }
  await languages.completeLesson(userId, lesson.value, today);

  const subjectId = await noteRepository.insertSubject(userId, "Cálculo");
  await noteRepository.insertNote(
    userId,
    { title: "Derivadas", body: "", items: [] },
    subjectId,
  );
  const noteId = await noteRepository.insertNote(userId, {
    title: "Ideas",
    body: "Viaje",
    items: [{ text: "Pasaporte", completed: true }],
  });
  await noteRepository.insertImage({
    id: crypto.randomUUID(),
    noteId,
    storageKey: `notas/${userId}/${crypto.randomUUID()}`,
    contentType: "image/webp",
    byteSize: 1200,
    width: 800,
    height: 600,
  });
}

describe("exportUserData", () => {
  it("includes everything the user stored", async () => {
    const userId = await createTestUser(db);
    await fillAccount(userId);

    const data = await exportUserData(db, userId);

    expect(data.formatVersion).toBe(5);
    expect(data.habits.habits.map((row) => row.name)).toEqual(["Vitamina"]);
    expect(data.habits.habitActivePeriods).toHaveLength(1);
    expect(data.habits.habitSchedules[0]?.weekdays).toEqual([1, 2, 3]);
    expect(data.habits.habitEntries).toHaveLength(1);
    expect(data.calendar.series.map((row) => row.title)).toEqual(["Boxeo"]);
    expect(data.calendar.seriesSubtasks.map((row) => row.title)).toEqual([
      "Guantes",
    ]);
    expect(data.calendar.activities.map((row) => row.title)).toEqual([
      "Mercado",
    ]);
    expect(data.calendar.activitySubtasks.map((row) => row.title)).toEqual([
      "Frutas",
    ]);
    expect(data.calendar.columns.map((row) => row.name)).toEqual([
      "Hacer",
      "Esperar en T3",
      "Virtual",
    ]);
    expect(data.languages.courses.map((row) => row.name)).toEqual(["Inglés"]);
    expect(data.languages.lessons[0]?.contentHtml).toBe("<p>Hello</p>");
    expect(data.languages.studySessions).toHaveLength(1);
    expect(data.languages.courseHabitLinks).toHaveLength(1);
    expect(data.study.subjects.map((row) => row.name)).toEqual(["Cálculo"]);
    expect(
      data.notes.notes.map((row) => [row.title, row.subjectId !== null]).sort(),
    ).toEqual([
      ["Derivadas", true],
      ["Ideas", false],
    ]);
    expect(data.notes.images).toMatchObject([
      { contentType: "image/webp", width: 800, height: 600 },
    ]);
    expect(data.notes.images[0]).not.toHaveProperty("storageKey");
    expect(data.notes.items).toMatchObject([
      { text: "Pasaporte", completed: true },
    ]);
  });

  it("never includes another user's data", async () => {
    const owner = await createTestUser(db);
    await fillAccount(owner);
    const stranger = await createTestUser(db);

    const data = await exportUserData(db, stranger);

    expect(data.habits.habits).toEqual([]);
    expect(data.habits.habitEntries).toEqual([]);
    expect(data.calendar.series).toEqual([]);
    expect(data.calendar.activities).toEqual([]);
    expect(data.calendar.columns).toEqual([]);
    expect(data.languages.courses).toEqual([]);
    expect(data.languages.lessons).toEqual([]);
    expect(data.notes.notes).toEqual([]);
    expect(data.study.subjects).toEqual([]);
    expect(data.notes.images).toEqual([]);
    expect(data.notes.items).toEqual([]);
  });

  it("can be serialised to JSON", async () => {
    const userId = await createTestUser(db);
    await fillAccount(userId);

    const text = JSON.stringify(await exportUserData(db, userId));

    expect(JSON.parse(text).habits.habits).toHaveLength(1);
  });
});
