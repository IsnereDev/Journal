import { beforeEach, describe, expect, it } from "vitest";
import { createHabitUseCases } from "@/modules/habits/application/use-cases";
import { createDrizzleHabitRepository } from "@/modules/habits/infrastructure/drizzle-habit-repository";
import { isoDate } from "@/shared/domain/local-date";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../../tests/integration/database";
import { createDrizzleLanguageRepository } from "../infrastructure/drizzle-language-repository";
import { createLinkedHabits } from "../infrastructure/habit-link-adapter";
import { createLanguageUseCases } from "./use-cases";

const db = connectTestDatabase();
const habits = createHabitUseCases(createDrizzleHabitRepository(db));
const languages = createLanguageUseCases(
  createDrizzleLanguageRepository(db),
  createLinkedHabits(habits),
);

const monday = isoDate("2026-11-30");
const tuesday = isoDate("2026-12-01");
const wednesday = isoDate("2026-12-02");
const daily = [1, 2, 3, 4, 5, 6, 7];

let userId: string;
let courseId: string;

async function unwrap<T>(
  promise: Promise<{ ok: true; value: T } | { ok: false; error: string }>,
): Promise<T> {
  const result = await promise;
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.value;
}

function addLesson(title: string, weekOf = monday, html = `<h1>${title}</h1>`) {
  return unwrap(languages.addLesson(userId, courseId, { title, html, weekOf }));
}

async function dashboard(today = wednesday) {
  const view = await languages.getDashboard(userId, courseId, today);
  if (!view) {
    throw new Error("Sin curso");
  }
  return view;
}

beforeEach(async () => {
  userId = await createTestUser(db);
  courseId = await unwrap(
    languages.createCourse(userId, { name: "Inglés", language: "EN" }),
  );
});

describe("courses", () => {
  it("are created with Sunday as the rest day", async () => {
    const [course] = await languages.listCourses(userId);

    expect(course).toMatchObject({
      name: "Inglés",
      language: "en",
      restWeekdays: [7],
      archived: false,
      linkedHabitId: null,
    });
  });

  it("reject a blank name", async () => {
    const result = await languages.createCourse(userId, {
      name: " ",
      language: "fr",
    });

    expect(result).toEqual({ ok: false, error: "invalid_name" });
  });

  it("allow only one active course at a time", async () => {
    const result = await languages.createCourse(userId, {
      name: "Francés",
      language: "fr",
    });

    expect(result).toEqual({ ok: false, error: "active_course_exists" });
  });

  it("start a new course once the previous one is archived", async () => {
    await languages.archiveCourse(userId, courseId, wednesday);

    const result = await languages.createCourse(userId, {
      name: "Francés",
      language: "fr",
    });

    expect(result.ok).toBe(true);
  });

  it("are not reactivated while another course is active", async () => {
    await languages.archiveCourse(userId, courseId, wednesday);
    await unwrap(
      languages.createCourse(userId, { name: "Francés", language: "fr" }),
    );

    const result = await languages.reactivateCourse(
      userId,
      courseId,
      wednesday,
    );

    expect(result).toEqual({ ok: false, error: "active_course_exists" });
  });

  it("keep each language separate", async () => {
    await languages.archiveCourse(userId, courseId, wednesday);
    const french = await unwrap(
      languages.createCourse(userId, { name: "Francés", language: "fr" }),
    );
    await languages.archiveCourse(userId, french, wednesday);
    await languages.reactivateCourse(userId, courseId, wednesday);
    const lessonId = await addLesson("Week 1");
    await languages.completeLesson(userId, lessonId, wednesday);

    const view = await languages.getDashboard(userId, french, wednesday);

    expect(view?.streak.current).toBe(0);
    expect(view?.lessons).toEqual([]);
  });
});

describe("lessons", () => {
  it("open the lesson of the current week with one button", async () => {
    await addLesson("Semana pasada", isoDate("2026-11-23"));
    await addLesson("Esta semana", wednesday);

    expect((await dashboard()).todayLesson?.title).toBe("Esta semana");
  });

  it("are stored under the Monday of their week", async () => {
    await addLesson("Esta semana", wednesday);

    expect((await dashboard()).lessons[0]?.weekStart).toBe(monday);
  });

  it("return their content only to the owner", async () => {
    const lessonId = await addLesson("Week 1", monday, "<p>Hello</p>");
    const stranger = await createTestUser(db);

    expect((await languages.getLesson(userId, lessonId))?.html).toBe(
      "<p>Hello</p>",
    );
    expect(await languages.getLesson(stranger, lessonId)).toBeNull();
  });

  it("reject the same file uploaded twice", async () => {
    await addLesson("Week 1", monday, "<p>Same</p>");

    const result = await languages.addLesson(userId, courseId, {
      title: "Week 1 otra vez",
      html: "<p>Same</p>",
      weekOf: monday,
    });

    expect(result).toEqual({ ok: false, error: "duplicate_lesson" });
  });

  it("reject an empty file", async () => {
    const result = await languages.addLesson(userId, courseId, {
      title: "Vacía",
      html: " ",
      weekOf: monday,
    });

    expect(result).toEqual({ ok: false, error: "empty_content" });
  });

  it("can be deleted", async () => {
    const lessonId = await addLesson("Week 1");

    await languages.deleteLesson(userId, lessonId);

    expect((await dashboard()).lessons).toEqual([]);
  });

  it("list the newest week first", async () => {
    await addLesson("Vieja", isoDate("2026-11-23"));
    await addLesson("Nueva", monday);

    expect((await dashboard()).lessons.map((lesson) => lesson.title)).toEqual([
      "Nueva",
      "Vieja",
    ]);
  });
});

describe("streak", () => {
  it("counts a day only when the lesson is marked as finished", async () => {
    const lessonId = await addLesson("Week 1");

    const before = await dashboard();
    await languages.completeLesson(userId, lessonId, wednesday);
    const after = await dashboard();

    expect(before.streak).toEqual({ current: 0, best: 0, studiedToday: false });
    expect(after.streak).toEqual({ current: 1, best: 1, studiedToday: true });
  });

  it("grows across consecutive days and survives finishing twice", async () => {
    const lessonId = await addLesson("Week 1");

    await languages.completeLesson(userId, lessonId, monday);
    await languages.completeLesson(userId, lessonId, tuesday);
    await languages.completeLesson(userId, lessonId, wednesday);
    await languages.completeLesson(userId, lessonId, wednesday);

    expect((await dashboard()).streak.current).toBe(3);
  });

  it("counts reviewing an old lesson as studying today", async () => {
    const old = await addLesson("Vieja", isoDate("2026-11-09"));

    await languages.completeLesson(userId, old, wednesday);

    expect((await dashboard()).streak.studiedToday).toBe(true);
  });
});

describe("linked habit", () => {
  async function createHabit() {
    return unwrap(
      habits.createHabit(
        userId,
        { name: "8am English 30m", icon: null, color: null, weekdays: daily },
        monday,
      ),
    );
  }

  it("is marked on its own when the lesson is finished", async () => {
    const habitId = await createHabit();
    await languages.linkHabit(userId, courseId, habitId);
    const lessonId = await addLesson("Week 1");

    await languages.completeLesson(userId, lessonId, wednesday);
    const week = await habits.getWeek(userId, wednesday, wednesday);

    expect(week.habits[0]?.cells[2]?.state).toBe("done");
  });

  it("can be unlinked", async () => {
    const habitId = await createHabit();
    await languages.linkHabit(userId, courseId, habitId);
    await languages.linkHabit(userId, courseId, null);
    const lessonId = await addLesson("Week 1");

    await languages.completeLesson(userId, lessonId, wednesday);
    const week = await habits.getWeek(userId, wednesday, wednesday);

    expect(week.habits[0]?.cells[2]?.state).toBe("pending");
  });

  it("rejects linking a habit that belongs to someone else", async () => {
    const stranger = await createTestUser(db);
    const foreignHabit = await unwrap(
      habits.createHabit(
        stranger,
        { name: "Ajeno", icon: null, color: null, weekdays: daily },
        monday,
      ),
    );

    const result = await languages.linkHabit(userId, courseId, foreignHabit);

    expect(result).toEqual({ ok: false, error: "habit_not_found" });
  });

  it("is archived and reactivated together with the course", async () => {
    const habitId = await createHabit();
    await languages.linkHabit(userId, courseId, habitId);

    await languages.archiveCourse(userId, courseId, wednesday);
    const whileArchived = await habits.listHabits(userId, wednesday);
    await languages.reactivateCourse(userId, courseId, wednesday);
    const afterReactivating = await habits.listHabits(userId, wednesday);

    expect(whileArchived[0]?.archived).toBe(true);
    expect(afterReactivating[0]?.archived).toBe(false);
  });
});

describe("deactivating the module", () => {
  it("keeps all the history of an archived course", async () => {
    const lessonId = await addLesson("Week 1");
    await languages.completeLesson(userId, lessonId, wednesday);

    await languages.archiveCourse(userId, courseId, wednesday);
    const view = await dashboard();

    expect(view.course.archived).toBe(true);
    expect(view.streak.best).toBe(1);
    expect(view.lessons).toHaveLength(1);
  });

  it("does not record study on an archived course", async () => {
    const lessonId = await addLesson("Week 1");
    await languages.archiveCourse(userId, courseId, tuesday);

    const result = await languages.completeLesson(userId, lessonId, wednesday);

    expect(result).toEqual({ ok: false, error: "course_archived" });
  });
});

describe("isolation between users", () => {
  it("does not expose or change another user's course", async () => {
    const lessonId = await addLesson("Privada");
    const stranger = await createTestUser(db);

    const results = await Promise.all([
      languages.addLesson(stranger, courseId, {
        title: "Intrusa",
        html: "<p>x</p>",
        weekOf: monday,
      }),
      languages.completeLesson(stranger, lessonId, wednesday),
      languages.deleteLesson(stranger, lessonId),
      languages.linkHabit(stranger, courseId, null),
      languages.archiveCourse(stranger, courseId, wednesday),
      languages.reactivateCourse(stranger, courseId, wednesday),
    ]);

    expect(results.every((result) => !result.ok)).toBe(true);
    expect(await languages.listCourses(stranger)).toEqual([]);
    expect(
      await languages.getDashboard(stranger, courseId, wednesday),
    ).toBeNull();
    expect((await dashboard()).lessons).toHaveLength(1);
    expect((await dashboard()).streak.current).toBe(0);
  });
});
