import { beforeEach, describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../../tests/integration/database";
import { createDrizzleHabitRepository } from "../infrastructure/drizzle-habit-repository";
import { createHabitUseCases } from "./use-cases";

const db = connectTestDatabase();
const habits = createHabitUseCases(createDrizzleHabitRepository(db));

const monday = isoDate("2026-11-30");
const tuesday = isoDate("2026-12-01");
const wednesday = isoDate("2026-12-02");
const daily = [1, 2, 3, 4, 5, 6, 7];
const thresholds = { green: 80, yellow: 50 };

let userId: string;

async function createHabit(name: string, weekdays = daily, on = monday) {
  const result = await habits.createHabit(
    userId,
    { name, icon: null, color: null, weekdays },
    on,
  );
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.value;
}

beforeEach(async () => {
  userId = await createTestUser(db);
});

describe("creating habits", () => {
  it("shows a new habit in the current week from the day it was created", async () => {
    await createHabit("Vitamina", daily, tuesday);

    const week = await habits.getWeek(userId, wednesday, wednesday);

    expect(week.habits.map((row) => row.name)).toEqual(["Vitamina"]);
    expect(week.habits[0]?.cells.map((cell) => cell.state)).toEqual([
      "not_applicable",
      "missed",
      "pending",
      "future",
      "future",
      "future",
      "future",
    ]);
  });

  it("rejects a blank name and an empty weekday selection", async () => {
    const blank = await habits.createHabit(
      userId,
      { name: "  ", icon: null, color: null, weekdays: daily },
      monday,
    );
    const noDays = await habits.createHabit(
      userId,
      { name: "Creatina", icon: null, color: null, weekdays: [] },
      monday,
    );

    expect(blank).toEqual({ ok: false, error: "invalid_name" });
    expect(noDays).toEqual({ ok: false, error: "invalid_weekdays" });
  });

  it("appends each new habit after the existing ones", async () => {
    await createHabit("Primero");
    await createHabit("Segundo");

    const list = await habits.listHabits(userId, monday);

    expect(list.map((habit) => habit.name)).toEqual(["Primero", "Segundo"]);
  });
});

describe("marking habits", () => {
  it("marks and unmarks a day", async () => {
    const habitId = await createHabit("Vitamina");

    await habits.setCompletion(
      userId,
      { habitId, date: monday, completed: true },
      wednesday,
    );
    const marked = await habits.getWeek(userId, wednesday, wednesday);
    await habits.setCompletion(
      userId,
      { habitId, date: monday, completed: false },
      wednesday,
    );
    const unmarked = await habits.getWeek(userId, wednesday, wednesday);

    expect(marked.habits[0]?.cells[0]?.state).toBe("done");
    expect(marked.days[0]?.completion.percent).toBe(100);
    expect(unmarked.habits[0]?.cells[0]?.state).toBe("missed");
  });

  it("is idempotent when the same day is marked twice", async () => {
    const habitId = await createHabit("Vitamina");
    const mark = () =>
      habits.setCompletion(
        userId,
        { habitId, date: monday, completed: true },
        wednesday,
      );

    await mark();
    const second = await mark();

    expect(second.ok).toBe(true);
  });

  it("rejects marking a future day", async () => {
    const habitId = await createHabit("Vitamina");

    const result = await habits.setCompletion(
      userId,
      { habitId, date: wednesday, completed: true },
      tuesday,
    );

    expect(result).toEqual({ ok: false, error: "future_date" });
  });

  it("rejects marking a day outside the fixed weekdays", async () => {
    const habitId = await createHabit("Creatina", [1, 2, 4]);

    const result = await habits.setCompletion(
      userId,
      { habitId, date: wednesday, completed: true },
      wednesday,
    );

    expect(result).toEqual({ ok: false, error: "not_applicable" });
  });
});

describe("changing a habit over time", () => {
  it("keeps the old frequency for the past when the weekdays change", async () => {
    const habitId = await createHabit("Creatina", daily, monday);

    await habits.updateHabit(
      userId,
      habitId,
      { name: "Creatina", icon: null, color: null, weekdays: [1] },
      wednesday,
    );
    const week = await habits.getWeek(userId, wednesday, wednesday);

    expect(week.habits[0]?.cells.map((cell) => cell.state)).toEqual([
      "missed",
      "missed",
      "not_applicable",
      "not_applicable",
      "not_applicable",
      "not_applicable",
      "not_applicable",
    ]);
  });

  it("keeps the history when the name changes", async () => {
    const habitId = await createHabit("Vitamina");
    await habits.setCompletion(
      userId,
      { habitId, date: monday, completed: true },
      wednesday,
    );

    await habits.updateHabit(
      userId,
      habitId,
      { name: "Vitamina D", icon: "💊", color: "#2f6f5e", weekdays: daily },
      wednesday,
    );
    const week = await habits.getWeek(userId, wednesday, wednesday);

    expect(week.habits[0]?.name).toBe("Vitamina D");
    expect(week.habits[0]?.cells[0]?.state).toBe("done");
  });

  it("hides an archived habit from the current week but keeps it in reports", async () => {
    const habitId = await createHabit("Francés", daily, isoDate("2026-11-01"));
    await habits.setCompletion(
      userId,
      { habitId, date: isoDate("2026-11-05"), completed: true },
      wednesday,
    );

    await habits.archiveHabit(userId, habitId, wednesday);
    const week = await habits.getWeek(userId, wednesday, wednesday);
    const report = await habits.getMonthlyReport(
      userId,
      "2026-11",
      wednesday,
      thresholds,
    );

    expect(week.habits).toEqual([]);
    expect(report.habits[0]?.name).toBe("Francés");
    expect(report.habits[0]?.completion).toEqual({
      done: 1,
      applicable: 30,
      percent: 3,
    });
  });

  it("does not count the archived time as missed after reactivating", async () => {
    const habitId = await createHabit("Francés", daily, isoDate("2026-11-01"));
    await habits.archiveHabit(userId, habitId, isoDate("2026-11-03"));
    await habits.reactivateHabit(userId, habitId, isoDate("2026-11-29"));

    const report = await habits.getMonthlyReport(
      userId,
      "2026-11",
      wednesday,
      thresholds,
    );

    expect(report.habits[0]?.completion.applicable).toBe(4);
  });

  it("rejects archiving twice and reactivating an active habit", async () => {
    const habitId = await createHabit("Francés");

    const reactivated = await habits.reactivateHabit(userId, habitId, tuesday);
    await habits.archiveHabit(userId, habitId, tuesday);
    const archivedAgain = await habits.archiveHabit(userId, habitId, tuesday);

    expect(reactivated).toEqual({ ok: false, error: "not_archived" });
    expect(archivedAgain).toEqual({ ok: false, error: "already_archived" });
  });

  it("accepts changes from a device whose day is still the previous one", async () => {
    const habitId = await createHabit("Leer", daily, wednesday);

    const edited = await habits.updateHabit(
      userId,
      habitId,
      { name: "Leer", icon: null, color: null, weekdays: [1, 3] },
      tuesday,
    );
    const archived = await habits.archiveHabit(userId, habitId, tuesday);
    const reactivated = await habits.reactivateHabit(userId, habitId, monday);
    const list = await habits.listHabits(userId, wednesday);

    expect(edited.ok).toBe(true);
    expect(archived.ok).toBe(true);
    expect(reactivated.ok).toBe(true);
    expect(list[0]).toMatchObject({ weekdays: [1, 3], archived: false });
  });

  it("saves a manual order", async () => {
    const first = await createHabit("Primero");
    const second = await createHabit("Segundo");

    await habits.reorderHabits(userId, [second, first]);
    const list = await habits.listHabits(userId, monday);

    expect(list.map((habit) => habit.name)).toEqual(["Segundo", "Primero"]);
  });

  it("deletes a habit with all its history", async () => {
    const habitId = await createHabit("Vitamina");
    await habits.setCompletion(
      userId,
      { habitId, date: monday, completed: true },
      wednesday,
    );

    await habits.deleteHabit(userId, habitId);

    expect(await habits.listHabits(userId, monday)).toEqual([]);
  });
});

describe("reports", () => {
  it("builds the yearly report from stored entries", async () => {
    const habitId = await createHabit("Vitamina", daily, isoDate("2026-11-29"));
    await habits.setCompletion(
      userId,
      { habitId, date: isoDate("2026-11-29"), completed: true },
      wednesday,
    );

    const report = await habits.getYearlyReport(userId, 2026, wednesday);

    expect(report.habits[0]?.months[10]).toEqual({
      done: 1,
      applicable: 2,
      percent: 50,
    });
  });
});

describe("isolation between users", () => {
  it("never shows another user's habits", async () => {
    await createHabit("Privado");
    const stranger = await createTestUser(db);

    const week = await habits.getWeek(stranger, wednesday, wednesday);

    expect(week.habits).toEqual([]);
  });

  it("does not let another user mark, edit, archive or delete a habit", async () => {
    const habitId = await createHabit("Privado");
    const stranger = await createTestUser(db);

    const marked = await habits.setCompletion(
      stranger,
      { habitId, date: monday, completed: true },
      wednesday,
    );
    const edited = await habits.updateHabit(
      stranger,
      habitId,
      { name: "Robado", icon: null, color: null, weekdays: daily },
      wednesday,
    );
    const archived = await habits.archiveHabit(stranger, habitId, wednesday);
    await habits.deleteHabit(stranger, habitId);
    await habits.reorderHabits(stranger, [habitId]);

    const list = await habits.listHabits(userId, monday);
    expect(marked).toEqual({ ok: false, error: "not_found" });
    expect(edited).toEqual({ ok: false, error: "not_found" });
    expect(archived).toEqual({ ok: false, error: "not_found" });
    expect(list.map((habit) => habit.name)).toEqual(["Privado"]);
  });
});
