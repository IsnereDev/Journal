import { beforeEach, describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../../tests/integration/database";
import type { ActivityContent } from "../domain/activity";
import type { CalendarKind } from "../domain/activity-style";
import type { CalendarWeek } from "../domain/calendar-week";
import { createDrizzleCalendarRepository } from "../infrastructure/drizzle-calendar-repository";
import { createCalendarUseCases, type Repeat } from "./use-cases";

const db = connectTestDatabase();
const calendar = createCalendarUseCases(createDrizzleCalendarRepository(db));

const monday = isoDate("2026-11-30");
const tuesday = isoDate("2026-12-01");
const wednesday = isoDate("2026-12-02");
const thursday = isoDate("2026-12-03");
const friday = isoDate("2026-12-04");
const nextMonday = isoDate("2026-12-07");
const today = wednesday;

const boxing: Repeat = {
  recurrence: { kind: "weekly", everyWeeks: 1, weekdays: [1, 3, 5] },
  end: { kind: "never" },
};

let userId: string;

function content(title: string, extra: Partial<ActivityContent> = {}) {
  return {
    title,
    icon: null,
    color: null,
    notes: null,
    importance: null,
    startTime: null,
    endTime: null,
    ...extra,
  };
}

async function create(
  title: string,
  date: string | null,
  options: {
    repeat?: Repeat;
    subtasks?: string[];
    calendar?: CalendarKind;
    extra?: Partial<ActivityContent>;
  } = {},
) {
  const result = await calendar.createActivity(
    userId,
    options.calendar ?? "personal",
    {
      content: content(title, options.extra),
      date: date ? isoDate(date) : null,
      subtasks: options.subtasks ?? [],
      repeat: options.repeat ?? null,
    },
  );
  if (!result.ok) {
    throw new Error(result.error);
  }
}

function week(day = today, kind: CalendarKind = "personal") {
  return calendar.getWeek(userId, kind, day, today);
}

function itemsOn(view: CalendarWeek, date: string) {
  return view.days.find((day) => day.date === date)?.items ?? [];
}

function titlesOn(view: CalendarWeek, date: string) {
  return itemsOn(view, date).map((item) => item.title);
}

function keyOn(view: CalendarWeek, date: string, title: string) {
  const item = itemsOn(view, date).find((one) => one.title === title);
  if (!item) {
    throw new Error(`No hay "${title}" el ${date}`);
  }
  return item.key;
}

beforeEach(async () => {
  userId = await createTestUser(db);
});

describe("unique activities", () => {
  it("appear on the day they were scheduled", async () => {
    await create("Calendario semanal", friday);

    expect(titlesOn(await week(), friday)).toEqual(["Calendario semanal"]);
  });

  it("can be completed and reopened", async () => {
    await create("Arreglarme", tuesday);
    const key = (await week()).overdue[0]?.key ?? "";

    await calendar.setCompleted(userId, key, true, today);
    const done = await week();
    await calendar.setCompleted(userId, key, false, today);
    const reopened = await week();

    expect(itemsOn(done, tuesday)[0]?.completed).toBe(true);
    expect(done.overdue).toEqual([]);
    expect(reopened.overdue).toHaveLength(1);
  });

  it("move to the overdue section when their day passes", async () => {
    await create("Pagar luz", monday);

    const view = await week();

    expect(titlesOn(view, monday)).toEqual([]);
    expect(view.overdue.map((item) => item.title)).toEqual(["Pagar luz"]);
  });

  it("stay overdue while looking at another week", async () => {
    await create("Pagar luz", monday);

    const view = await week(nextMonday);

    expect(view.overdue.map((item) => item.title)).toEqual(["Pagar luz"]);
  });

  it("leave the overdue section when dragged to a new day", async () => {
    await create("Pagar luz", monday);
    const key = (await week()).overdue[0]?.key ?? "";

    await calendar.moveItem(userId, key, friday, [key]);
    const view = await week();

    expect(view.overdue).toEqual([]);
    expect(titlesOn(view, friday)).toEqual(["Pagar luz"]);
  });

  it("live in the undated tray until they get a date", async () => {
    await create("Algún día", null);
    const key = (await week()).undated[0]?.key ?? "";

    await calendar.moveItem(userId, key, thursday, [key]);
    const view = await week();

    expect(view.undated).toEqual([]);
    expect(titlesOn(view, thursday)).toEqual(["Algún día"]);
  });

  it("are placed on today when an undated one is completed", async () => {
    await create("Algún día", null);
    const key = (await week()).undated[0]?.key ?? "";

    await calendar.setCompleted(userId, key, true, today);
    const view = await week();

    expect(view.undated).toEqual([]);
    expect(itemsOn(view, today)[0]?.completed).toBe(true);
  });

  it("can be edited", async () => {
    await create("Crossfit", thursday);
    const key = keyOn(await week(), thursday, "Crossfit");

    await calendar.updateItem(
      userId,
      key,
      {
        content: content("Crossfit 5pm", {
          importance: "important",
          startTime: "17:00",
          endTime: "18:00",
        }),
        date: friday,
      },
      "this",
    );
    const [item] = itemsOn(await week(), friday);

    expect(item).toMatchObject({
      title: "Crossfit 5pm",
      importance: "important",
      startTime: "17:00",
      endTime: "18:00",
    });
  });

  it("can be deleted", async () => {
    await create("Crossfit", thursday);
    const key = keyOn(await week(), thursday, "Crossfit");

    await calendar.deleteItem(userId, key, "this");

    expect(titlesOn(await week(), thursday)).toEqual([]);
  });

  it("reject invalid input", async () => {
    const blank = await calendar.createActivity(userId, "personal", {
      content: content("  "),
      date: thursday,
      subtasks: [],
      repeat: null,
    });
    const noDate = await calendar.createActivity(userId, "personal", {
      content: content("Boxeo"),
      date: null,
      subtasks: [],
      repeat: boxing,
    });
    const badEnd = await calendar.createActivity(userId, "personal", {
      content: content("Boxeo"),
      date: thursday,
      subtasks: [],
      repeat: { ...boxing, end: { kind: "on", date: monday } },
    });
    const badRule = await calendar.createActivity(userId, "personal", {
      content: content("Boxeo"),
      date: thursday,
      subtasks: [],
      repeat: {
        recurrence: { kind: "weekly", everyWeeks: 1, weekdays: [] },
        end: { kind: "never" },
      },
    });

    expect(blank).toEqual({ ok: false, error: "invalid_title" });
    expect(noDate).toEqual({ ok: false, error: "date_required" });
    expect(badEnd).toEqual({ ok: false, error: "invalid_end" });
    expect(badRule).toEqual({ ok: false, error: "invalid_recurrence" });
  });
});

describe("recurring activities", () => {
  it("load on their own every week", async () => {
    await create("Boxeo", monday, { repeat: boxing });

    const thisWeek = await week();
    const farWeek = await week(isoDate("2027-06-16"));

    expect(titlesOn(thisWeek, monday)).toEqual(["Boxeo"]);
    expect(titlesOn(thisWeek, wednesday)).toEqual(["Boxeo"]);
    expect(titlesOn(farWeek, isoDate("2027-06-14"))).toEqual(["Boxeo"]);
  });

  it("complete one occurrence without touching the others", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const key = keyOn(await week(), monday, "Boxeo");

    await calendar.setCompleted(userId, key, true, today);
    const view = await week();

    expect(itemsOn(view, monday)[0]?.completed).toBe(true);
    expect(itemsOn(view, wednesday)[0]?.completed).toBe(false);
    expect(itemsOn(view, monday)).toHaveLength(1);
  });

  it("move one occurrence without changing the series", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const key = keyOn(await week(), wednesday, "Boxeo");

    await calendar.moveItem(userId, key, thursday, [key]);
    const view = await week();
    const next = await week(nextMonday);

    expect(titlesOn(view, wednesday)).toEqual([]);
    expect(titlesOn(view, thursday)).toEqual(["Boxeo"]);
    expect(titlesOn(next, isoDate("2026-12-09"))).toEqual(["Boxeo"]);
  });

  it("edit only one occurrence", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const key = keyOn(await week(), wednesday, "Boxeo");

    await calendar.updateItem(
      userId,
      key,
      { content: content("Boxeo con sparring") },
      "this",
    );
    const view = await week();

    expect(titlesOn(view, wednesday)).toEqual(["Boxeo con sparring"]);
    expect(titlesOn(view, friday)).toEqual(["Boxeo"]);
  });

  it("edit this and the following ones without rewriting the past", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const mondayKey = keyOn(await week(), monday, "Boxeo");
    await calendar.setCompleted(userId, mondayKey, true, today);
    const key = keyOn(await week(), wednesday, "Boxeo");

    await calendar.updateItem(
      userId,
      key,
      {
        content: content("Kickboxing"),
        recurrence: { kind: "weekly", everyWeeks: 1, weekdays: [3, 6] },
      },
      "following",
    );
    const view = await week();

    expect(itemsOn(view, monday)[0]).toMatchObject({
      title: "Boxeo",
      completed: true,
    });
    expect(titlesOn(view, wednesday)).toEqual(["Kickboxing"]);
    expect(titlesOn(view, friday)).toEqual([]);
    expect(titlesOn(view, isoDate("2026-12-05"))).toEqual(["Kickboxing"]);
  });

  it("update the whole series when editing from its first occurrence", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const key = keyOn(await week(), monday, "Boxeo");

    await calendar.updateItem(
      userId,
      key,
      { content: content("Boxeo 6pm", { startTime: "18:00" }) },
      "following",
    );
    const view = await week();

    expect(titlesOn(view, monday)).toEqual(["Boxeo 6pm"]);
    expect(titlesOn(view, friday)).toEqual(["Boxeo 6pm"]);
  });

  it("carry an already touched pending occurrence into the edited series", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const fridayKey = keyOn(await week(), friday, "Boxeo");
    await calendar.addSubtask(userId, fridayKey, "Llevar guantes");
    const key = keyOn(await week(), wednesday, "Boxeo");

    await calendar.updateItem(
      userId,
      key,
      { content: content("Kickboxing") },
      "following",
    );
    const view = await week();

    expect(itemsOn(view, friday)).toHaveLength(1);
    expect(itemsOn(view, friday)[0]).toMatchObject({ title: "Kickboxing" });
    expect(itemsOn(view, friday)[0]?.subtasks[0]?.title).toBe("Llevar guantes");
  });

  it("delete a single occurrence", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const key = keyOn(await week(), wednesday, "Boxeo");

    await calendar.deleteItem(userId, key, "this");
    const view = await week();

    expect(titlesOn(view, wednesday)).toEqual([]);
    expect(titlesOn(view, friday)).toEqual(["Boxeo"]);
  });

  it("end a series keeping its past", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const mondayKey = keyOn(await week(), monday, "Boxeo");
    await calendar.setCompleted(userId, mondayKey, true, today);
    const key = keyOn(await week(), friday, "Boxeo");

    await calendar.deleteItem(userId, key, "following");
    const view = await week();
    const next = await week(nextMonday);

    expect(itemsOn(view, monday)[0]?.completed).toBe(true);
    expect(titlesOn(view, wednesday)).toEqual(["Boxeo"]);
    expect(titlesOn(view, friday)).toEqual([]);
    expect(titlesOn(next, nextMonday)).toEqual([]);
  });

  it("delete a whole series with its history", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const key = keyOn(await week(), wednesday, "Boxeo");

    await calendar.deleteItem(userId, key, "all");

    expect(titlesOn(await week(), monday)).toEqual([]);
  });

  it("delete the series when ending it from its first occurrence", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const key = keyOn(await week(), monday, "Boxeo");

    await calendar.deleteItem(userId, key, "following");

    expect(titlesOn(await week(), wednesday)).toEqual([]);
  });

  it("stop after the requested number of times", async () => {
    await create("Curso", monday, {
      repeat: { ...boxing, end: { kind: "after", count: 2 } },
    });

    const view = await week();

    expect(titlesOn(view, monday)).toEqual(["Curso"]);
    expect(titlesOn(view, wednesday)).toEqual(["Curso"]);
    expect(titlesOn(view, friday)).toEqual([]);
  });

  it("stop on the chosen end date", async () => {
    await create("Curso", monday, {
      repeat: { ...boxing, end: { kind: "on", date: wednesday } },
    });

    expect(titlesOn(await week(), friday)).toEqual([]);
  });

  it("reject a key for a day that is not an occurrence", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const key = keyOn(await week(), monday, "Boxeo");
    const forged = key.replace(monday, tuesday);

    const result = await calendar.setCompleted(userId, forged, true, today);

    expect(result).toEqual({ ok: false, error: "not_found" });
  });
});

describe("subtasks", () => {
  it("can be added, checked and removed on a unique activity", async () => {
    await create("Mercado", thursday, { subtasks: ["Frutas", "  ", "Café"] });
    const key = keyOn(await week(), thursday, "Mercado");

    await calendar.addSubtask(userId, key, "Pan");
    await calendar.setSubtaskCompleted(userId, key, 1, true);
    await calendar.deleteSubtask(userId, key, 0);
    const [item] = itemsOn(await week(), thursday);

    expect(item?.subtasks).toEqual([
      { title: "Café", position: 1, completed: true },
      { title: "Pan", position: 2, completed: false },
    ]);
  });

  it("start unchecked on every occurrence of a series", async () => {
    await create("Boxeo", monday, { repeat: boxing, subtasks: ["Guantes"] });
    const key = keyOn(await week(), monday, "Boxeo");

    await calendar.setSubtaskCompleted(userId, key, 0, true);
    const view = await week();

    expect(itemsOn(view, monday)[0]?.subtasks[0]?.completed).toBe(true);
    expect(itemsOn(view, wednesday)[0]?.subtasks[0]?.completed).toBe(false);
  });

  it("reject a blank subtask", async () => {
    await create("Mercado", thursday);
    const key = keyOn(await week(), thursday, "Mercado");

    const result = await calendar.addSubtask(userId, key, "   ");

    expect(result).toEqual({ ok: false, error: "invalid_subtask" });
  });
});

describe("manual order", () => {
  it("is saved for the whole day, including recurring cards", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    await create("Escribir tesis", wednesday);
    const before = await week();
    const boxingKey = keyOn(before, wednesday, "Boxeo");
    const thesisKey = keyOn(before, wednesday, "Escribir tesis");

    await calendar.reorderDay(userId, wednesday, [thesisKey, boxingKey]);

    expect(titlesOn(await week(), wednesday)).toEqual([
      "Escribir tesis",
      "Boxeo",
    ]);
  });

  it("sends a card added later to the end", async () => {
    await create("Primera", wednesday);
    await create("Segunda", wednesday);
    const before = await week();
    await calendar.reorderDay(userId, wednesday, [
      keyOn(before, wednesday, "Segunda"),
      keyOn(before, wednesday, "Primera"),
    ]);

    await create("Nueva", wednesday);

    expect(titlesOn(await week(), wednesday)).toEqual([
      "Segunda",
      "Primera",
      "Nueva",
    ]);
  });
});

describe("item details", () => {
  it("describe a unique activity and a recurring one", async () => {
    await create("Mercado", thursday, { subtasks: ["Frutas"] });
    await create("Boxeo", monday, { repeat: boxing, subtasks: ["Guantes"] });
    const view = await week();

    const unique = await calendar.getItemDetails(
      userId,
      keyOn(view, thursday, "Mercado"),
    );
    const recurring = await calendar.getItemDetails(
      userId,
      keyOn(view, monday, "Boxeo"),
    );

    expect(unique).toMatchObject({
      date: thursday,
      recurrence: null,
      subtasks: ["Frutas"],
    });
    expect(recurring).toMatchObject({
      date: monday,
      recurrence: boxing.recurrence,
      subtasks: ["Guantes"],
    });
  });

  it("describe an occurrence that already has its own state", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const key = keyOn(await week(), monday, "Boxeo");
    await calendar.setCompleted(userId, key, true, today);

    const details = await calendar.getItemDetails(
      userId,
      keyOn(await week(), monday, "Boxeo"),
    );

    expect(details?.recurrence).toEqual(boxing.recurrence);
  });

  it("are missing for an unknown key", async () => {
    expect(await calendar.getItemDetails(userId, "nope")).toBeNull();
  });
});

describe("isolation between users", () => {
  it("never shows another user's calendar", async () => {
    await create("Clase de piano", monday, { repeat: boxing });
    await create("Privado", thursday);
    const stranger = await createTestUser(db);

    const view = await calendar.getWeek(stranger, "personal", today, today);

    expect(view.days.flatMap((day) => day.items)).toEqual([]);
    expect(view.overdue).toEqual([]);
  });

  it("does not let another user change anything", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    await create("Privado", thursday, { subtasks: ["Secreto"] });
    const view = await week();
    const recurringKey = keyOn(view, wednesday, "Boxeo");
    const uniqueKey = keyOn(view, thursday, "Privado");
    const stranger = await createTestUser(db);

    const results = await Promise.all([
      calendar.setCompleted(stranger, uniqueKey, true, today),
      calendar.setCompleted(stranger, recurringKey, true, today),
      calendar.moveItem(stranger, uniqueKey, friday, [uniqueKey]),
      calendar.updateItem(
        stranger,
        uniqueKey,
        { content: content("X") },
        "this",
      ),
      calendar.updateItem(
        stranger,
        recurringKey,
        { content: content("X") },
        "following",
      ),
      calendar.addSubtask(stranger, uniqueKey, "X"),
      calendar.setSubtaskCompleted(stranger, uniqueKey, 0, true),
      calendar.deleteSubtask(stranger, uniqueKey, 0),
      calendar.deleteItem(stranger, recurringKey, "all"),
    ]);
    await calendar.deleteItem(stranger, uniqueKey, "this");
    await calendar.reorderDay(stranger, thursday, [uniqueKey]);

    const after = await week();
    expect(results.every((result) => !result.ok)).toBe(true);
    expect(itemsOn(after, thursday)[0]).toMatchObject({
      title: "Privado",
      completed: false,
      subtasks: [{ title: "Secreto", position: 0, completed: false }],
    });
    expect(titlesOn(after, wednesday)).toEqual(["Boxeo"]);
    expect(await calendar.getItemDetails(stranger, uniqueKey)).toBeNull();
  });
});

describe("the work calendar", () => {
  it("keeps its activities apart from the personal ones", async () => {
    await create("Release notes", thursday, { calendar: "work" });
    await create("Boxeo", thursday);

    expect(titlesOn(await week(today, "work"), thursday)).toEqual([
      "Release notes",
    ]);
    expect(titlesOn(await week(), thursday)).toEqual(["Boxeo"]);
  });

  it("keeps its overdue and undated activities apart", async () => {
    await create("Revisar PRs", monday, { calendar: "work" });
    await create("Cierre de semana", null, { calendar: "work" });

    const personal = await week();
    const work = await week(today, "work");

    expect(personal.overdue).toEqual([]);
    expect(personal.undated).toEqual([]);
    expect(work.overdue.map((item) => item.title)).toEqual(["Revisar PRs"]);
    expect(work.undated.map((item) => item.title)).toEqual([
      "Cierre de semana",
    ]);
  });

  it("keeps a repeated activity in the work calendar after editing and completing it", async () => {
    await create("Daily", monday, {
      calendar: "work",
      repeat: {
        recurrence: {
          kind: "weekly",
          everyWeeks: 1,
          weekdays: [1, 2, 3, 4, 5],
        },
        end: { kind: "never" },
      },
    });
    const key = keyOn(await week(today, "work"), thursday, "Daily");

    await calendar.setCompleted(userId, key, true, today);
    await calendar.updateItem(
      userId,
      keyOn(await week(today, "work"), friday, "Daily"),
      { content: content("Daily con el equipo") },
      "following",
    );

    const work = await week(today, "work");
    expect(titlesOn(work, thursday)).toEqual(["Daily"]);
    expect(itemsOn(work, thursday)[0]?.completed).toBe(true);
    expect(titlesOn(work, friday)).toEqual(["Daily con el equipo"]);
    expect(titlesOn(await week(), friday)).toEqual([]);
  });
});

describe("icons and colors", () => {
  it("are saved with the activity", async () => {
    await create("Boxeo", thursday, {
      extra: { icon: "boxing-glove", color: "red" },
    });

    expect(itemsOn(await week(), thursday)[0]).toMatchObject({
      icon: "boxing-glove",
      color: "red",
    });
  });

  it("are rejected when they are not in the catalog", async () => {
    const result = await calendar.createActivity(userId, "personal", {
      content: { ...content("Boxeo"), icon: "🥊" },
      date: thursday,
      subtasks: [],
      repeat: null,
    });

    expect(result).toEqual({ ok: false, error: "invalid_style" });
  });
});

describe("duplicating", () => {
  it("places a copy right below the original with its subtasks unchecked", async () => {
    await create("Boxeo", thursday, {
      subtasks: ["Guantes", "Vendas"],
      extra: { icon: "boxing-glove", color: "red", notes: "Llevar agua" },
    });
    await create("Mercado", thursday);
    const original = keyOn(await week(), thursday, "Boxeo");
    await calendar.setSubtaskCompleted(userId, original, 0, true);

    const result = await calendar.duplicateItem(userId, original, today);

    const items = itemsOn(await week(), thursday);
    expect(result.ok).toBe(true);
    expect(items.map((item) => item.title)).toEqual([
      "Boxeo",
      "Boxeo",
      "Mercado",
    ]);
    expect(items[1]).toMatchObject({
      icon: "boxing-glove",
      color: "red",
      notes: "Llevar agua",
      completed: false,
      isRecurring: false,
    });
    expect(items[1]?.subtasks.map((one) => one.completed)).toEqual([
      false,
      false,
    ]);
  });

  it("turns a repetition into a single activity and leaves the series alone", async () => {
    await create("Boxeo", monday, { repeat: boxing });
    const occurrence = keyOn(await week(), friday, "Boxeo");

    await calendar.duplicateItem(userId, occurrence, today);

    const items = itemsOn(await week(), friday);
    expect(items.map((item) => item.isRecurring)).toEqual([true, false]);
    expect(titlesOn(await week(), wednesday)).toEqual(["Boxeo"]);
  });

  it("keeps the copy in the same calendar", async () => {
    await create("Release notes", null, { calendar: "work" });
    const original = (await week(today, "work")).undated[0]?.key ?? "";

    await calendar.duplicateItem(userId, original, today);

    expect((await week(today, "work")).undated).toHaveLength(2);
    expect((await week()).undated).toHaveLength(0);
  });
});
