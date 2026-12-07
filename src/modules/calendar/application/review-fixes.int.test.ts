import { beforeEach, describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../../tests/integration/database";
import type { CalendarWeek } from "../domain/calendar-week";
import { createDrizzleCalendarRepository } from "../infrastructure/drizzle-calendar-repository";
import { createCalendarUseCases, type Repeat } from "./use-cases";

const db = connectTestDatabase();
const calendar = createCalendarUseCases(createDrizzleCalendarRepository(db));

const monday = isoDate("2026-11-30");
const wednesday = isoDate("2026-12-02");
const friday = isoDate("2026-12-04");
const nextMonday = isoDate("2026-12-07");
const nextWednesday = isoDate("2026-12-09");
const previousMonday = isoDate("2026-11-23");
const today = monday;

const everyMonday: Repeat = {
  recurrence: { kind: "weekly", everyWeeks: 1, weekdays: [1] },
  end: { kind: "never" },
};

let userId: string;

function content(title: string) {
  return {
    title,
    icon: null,
    color: null,
    notes: null,
    importance: null,
    startTime: null,
    endTime: null,
  };
}

async function create(title: string, date: string, repeat: Repeat | null) {
  const result = await calendar.createActivity(userId, "personal", {
    content: content(title),
    date: isoDate(date),
    subtasks: [],
    repeat,
  });
  if (!result.ok) {
    throw new Error(result.error);
  }
}

function week(day: string) {
  return calendar.getWeek(userId, "personal", isoDate(day), today);
}

function itemsOn(view: CalendarWeek, date: string) {
  return view.days.find((day) => day.date === date)?.items ?? [];
}

function keyOn(view: CalendarWeek, date: string) {
  const [item] = itemsOn(view, date);
  if (!item) {
    throw new Error(`Sin actividad el ${date}`);
  }
  return item.key;
}

beforeEach(async () => {
  userId = await createTestUser(db);
});

describe("clearing the date of a finished activity", () => {
  it("returns it to the undated tray as pending instead of hiding it", async () => {
    await create("Mercado", wednesday, null);
    const key = keyOn(await week(wednesday), wednesday);
    await calendar.setCompleted(userId, key, true, today);

    await calendar.moveItem(userId, key, null, []);
    const view = await week(wednesday);

    expect(view.undated.map((item) => item.title)).toEqual(["Mercado"]);
    expect(view.undated[0]?.completed).toBe(false);
  });

  it("does the same when the date is removed from the edit form", async () => {
    await create("Mercado", wednesday, null);
    const key = keyOn(await week(wednesday), wednesday);
    await calendar.setCompleted(userId, key, true, today);

    await calendar.updateItem(
      userId,
      key,
      { content: content("Mercado"), date: null },
      "this",
    );

    expect((await week(wednesday)).undated).toHaveLength(1);
  });
});

describe("changing the weekdays of this and the following ones", () => {
  const toWednesdays = {
    content: content("Boxeo"),
    recurrence: {
      kind: "weekly" as const,
      everyWeeks: 1 as const,
      weekdays: [3 as const],
    },
  };

  it("does not leave a pending card behind on the old weekday", async () => {
    await create("Boxeo", monday, everyMonday);
    await calendar.addSubtask(
      userId,
      keyOn(await week(nextMonday), nextMonday),
      "Guantes",
    );

    await calendar.updateItem(
      userId,
      keyOn(await week(monday), monday),
      toWednesdays,
      "following",
    );
    const next = await week(nextMonday);

    expect(itemsOn(next, nextMonday)).toEqual([]);
    expect(itemsOn(next, nextWednesday).map((item) => item.title)).toEqual([
      "Boxeo",
    ]);
  });

  it("keeps an occurrence that was already done as history", async () => {
    await create("Boxeo", previousMonday, everyMonday);
    const doneKey = keyOn(await week(monday), monday);
    await calendar.setCompleted(userId, doneKey, true, today);

    await calendar.updateItem(
      userId,
      keyOn(await week(monday), monday),
      toWednesdays,
      "following",
    );
    const view = await week(monday);

    expect(itemsOn(view, monday)).toHaveLength(1);
    expect(itemsOn(view, monday)[0]).toMatchObject({
      completed: true,
      isRecurring: false,
    });
    expect(itemsOn(view, wednesday).map((item) => item.title)).toEqual([
      "Boxeo",
    ]);
  });
});

describe("deleting a series that was edited before", () => {
  async function splitSeries() {
    await create("Boxeo", previousMonday, everyMonday);
    await calendar.updateItem(
      userId,
      keyOn(await week(monday), monday),
      { content: content("Boxeo nuevo") },
      "following",
    );
  }

  it("removes every segment when deleting the whole series", async () => {
    await splitSeries();

    await calendar.deleteItem(
      userId,
      keyOn(await week(nextMonday), nextMonday),
      "all",
    );

    expect(itemsOn(await week(previousMonday), previousMonday)).toEqual([]);
    expect(itemsOn(await week(nextMonday), nextMonday)).toEqual([]);
  });

  it("removes the later segments when ending it from an old occurrence", async () => {
    await create("Boxeo", isoDate("2026-11-16"), everyMonday);
    await calendar.updateItem(
      userId,
      keyOn(await week(monday), monday),
      { content: content("Boxeo nuevo") },
      "following",
    );

    await calendar.deleteItem(
      userId,
      keyOn(await week(previousMonday), previousMonday),
      "following",
    );

    expect(
      itemsOn(await week("2026-11-16"), "2026-11-16").map((i) => i.title),
    ).toEqual(["Boxeo"]);
    expect(itemsOn(await week(previousMonday), previousMonday)).toEqual([]);
    expect(itemsOn(await week(nextMonday), nextMonday)).toEqual([]);
  });
});

describe("stale keys", () => {
  it("are rejected after the series ended before that day", async () => {
    await create("Boxeo", monday, everyMonday);
    const staleKey = keyOn(await week("2026-12-21"), "2026-12-21");
    await calendar.deleteItem(
      userId,
      keyOn(await week("2026-12-14"), "2026-12-14"),
      "following",
    );

    const deleted = await calendar.deleteItem(userId, staleKey, "following");
    const edited = await calendar.updateItem(
      userId,
      staleKey,
      { content: content("Fantasma") },
      "following",
    );

    expect(deleted).toEqual({ ok: false, error: "not_found" });
    expect(edited).toEqual({ ok: false, error: "not_found" });
    expect(itemsOn(await week("2026-12-14"), "2026-12-14")).toEqual([]);
    expect(itemsOn(await week(nextMonday), nextMonday)).toHaveLength(1);
  });
});

describe("invalid yearly dates", () => {
  it("are rejected instead of crashing", async () => {
    const result = await calendar.createActivity(userId, "personal", {
      content: content("Imposible"),
      date: friday,
      subtasks: [],
      repeat: {
        recurrence: { kind: "yearly", month: 2, day: 30 },
        end: { kind: "after", count: 3 },
      },
    });

    expect(result).toEqual({ ok: false, error: "invalid_recurrence" });
  });
});
