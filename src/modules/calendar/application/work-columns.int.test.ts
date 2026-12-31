import { beforeEach, describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../../tests/integration/database";
import type { DayBoard } from "../domain/day-board";
import { createDrizzleCalendarRepository } from "../infrastructure/drizzle-calendar-repository";
import { createCalendarUseCases, type Repeat } from "./use-cases";

const db = connectTestDatabase();
const calendar = createCalendarUseCases(createDrizzleCalendarRepository(db));

const today = isoDate("2026-12-02");
const tomorrow = isoDate("2026-12-03");
const lastWeek = isoDate("2026-11-25");

const everyWednesday: Repeat = {
  recurrence: { kind: "weekly", everyWeeks: 1, weekdays: [3] },
  end: { kind: "never" },
};

let userId: string;

function day(date = today, owner = userId) {
  return calendar.getDay(owner, "work", date, today);
}

function columnNamed(board: DayBoard, name: string) {
  const column = board.columns.find((one) => one.name === name);
  if (!column) {
    throw new Error(`No existe la columna ${name}`);
  }
  return column;
}

function titlesIn(board: DayBoard, name: string) {
  return columnNamed(board, name).items.map((item) => item.title);
}

function keyOf(board: DayBoard, title: string) {
  const item = [
    ...board.overdue,
    ...board.columns.flatMap((column) => column.items),
  ].find((one) => one.title === title);
  if (!item) {
    throw new Error(`No existe la actividad ${title}`);
  }
  return item.key;
}

async function create(
  title: string,
  options: {
    date?: string;
    columnId?: string;
    repeat?: Repeat;
    owner?: string;
  } = {},
) {
  return calendar.createActivity(options.owner ?? userId, "work", {
    content: {
      title,
      icon: null,
      color: null,
      notes: null,
      importance: null,
      startTime: null,
      endTime: null,
    },
    date: isoDate(options.date ?? today),
    subtasks: [],
    repeat: options.repeat ?? null,
    columnId: options.columnId ?? null,
  });
}

beforeEach(async () => {
  userId = await createTestUser(db);
});

describe("the starting columns", () => {
  it("exist the first time the day is opened", async () => {
    const board = await day();

    expect(board.columns.map((column) => column.name)).toEqual([
      "Hacer",
      "Esperar en T3",
      "Virtual",
    ]);
    expect(board.date).toBe(today);
    expect(board.isToday).toBe(true);
  });

  it("are not created twice, even when the day opens twice at once", async () => {
    await Promise.all([day(), day(), day(tomorrow)]);

    expect((await day()).columns).toHaveLength(3);
  });

  it("stay as they were left after a rename", async () => {
    const first = await day();
    await calendar.renameColumn(
      userId,
      "work",
      columnNamed(first, "Virtual").id,
      "Máquina virtual",
    );

    expect((await day()).columns.map((column) => column.name)).toEqual([
      "Hacer",
      "Esperar en T3",
      "Máquina virtual",
    ]);
  });
});

describe("activities in the day", () => {
  it("start in the first column", async () => {
    await create("Revisar correo");

    expect(titlesIn(await day(), "Hacer")).toEqual(["Revisar correo"]);
  });

  it("are created in the column where they were written", async () => {
    const board = await day();
    const result = await create("Esperar respuesta", {
      columnId: columnNamed(board, "Esperar en T3").id,
    });

    expect(result.ok).toBe(true);
    const after = await day();
    expect(titlesIn(after, "Esperar en T3")).toEqual(["Esperar respuesta"]);
    expect(titlesIn(after, "Hacer")).toEqual([]);
  });

  it("move to another column in the order they were dropped", async () => {
    await create("Uno");
    await create("Dos");
    await create("Tres");
    const board = await day();
    const virtual = columnNamed(board, "Virtual").id;
    const one = keyOf(board, "Uno");
    const two = keyOf(board, "Dos");
    const three = keyOf(board, "Tres");

    await calendar.placeInColumn(
      userId,
      "work",
      three,
      { columnId: virtual, date: today },
      [one, two, three],
    );
    const moved = await calendar.placeInColumn(
      userId,
      "work",
      one,
      { columnId: virtual, date: today },
      [two, one, three],
    );

    expect(moved.ok).toBe(true);
    const after = await day();
    expect(titlesIn(after, "Hacer")).toEqual(["Dos"]);
    expect(titlesIn(after, "Virtual")).toEqual(["Uno", "Tres"]);
    const week = await calendar.getWeek(userId, "work", today, today);
    expect(
      week.days.find((one) => one.date === today)?.items.map((i) => i.title),
    ).toEqual(["Dos", "Uno", "Tres"]);
  });

  it("leave the overdue list when they are dropped in a column of the day", async () => {
    await create("Pendiente vieja", { date: lastWeek });
    const board = await day();
    expect(board.overdue.map((item) => item.title)).toEqual([
      "Pendiente vieja",
    ]);
    const key = keyOf(board, "Pendiente vieja");

    await calendar.placeInColumn(
      userId,
      "work",
      key,
      { columnId: columnNamed(board, "Hacer").id, date: today },
      [key],
    );

    const after = await day();
    expect(after.overdue).toEqual([]);
    expect(titlesIn(after, "Hacer")).toEqual(["Pendiente vieja"]);
  });

  it("of a repetition change column only on that day", async () => {
    await create("Reunión semanal", { repeat: everyWednesday });
    const board = await day();
    const key = keyOf(board, "Reunión semanal");

    await calendar.placeInColumn(
      userId,
      "work",
      key,
      { columnId: columnNamed(board, "Virtual").id, date: today },
      [key],
    );

    expect(titlesIn(await day(), "Virtual")).toEqual(["Reunión semanal"]);
    const nextWeek = await day(isoDate("2026-12-09"));
    expect(titlesIn(nextWeek, "Hacer")).toEqual(["Reunión semanal"]);
    expect(titlesIn(nextWeek, "Virtual")).toEqual([]);
  });

  it("keep their column when they are duplicated", async () => {
    const board = await day();
    await create("Desplegar", { columnId: columnNamed(board, "Virtual").id });
    const key = keyOf(await day(), "Desplegar");

    await calendar.duplicateItem(userId, key, today);

    expect(titlesIn(await day(), "Virtual")).toEqual([
      "Desplegar",
      "Desplegar",
    ]);
  });

  it("of the personal calendar cannot be placed in a work column", async () => {
    const board = await day();
    await calendar.createActivity(userId, "personal", {
      content: {
        title: "Boxeo",
        icon: null,
        color: null,
        notes: null,
        importance: null,
        startTime: null,
        endTime: null,
      },
      date: today,
      subtasks: [],
      repeat: null,
    });
    const personal = await calendar.getWeek(userId, "personal", today, today);
    const key = personal.days.find((one) => one.date === today)?.items[0]?.key;

    const result = await calendar.placeInColumn(
      userId,
      "work",
      key as string,
      { columnId: columnNamed(board, "Virtual").id, date: today },
      [],
    );

    expect(result).toEqual({ ok: false, error: "not_found" });
  });
});

describe("changing the columns", () => {
  it("adds a new one at the end, on every day", async () => {
    const result = await calendar.createColumn(userId, "work", "  Revisión ");

    expect(result.ok).toBe(true);
    expect((await day(tomorrow)).columns.map((column) => column.name)).toEqual([
      "Hacer",
      "Esperar en T3",
      "Virtual",
      "Revisión",
    ]);
  });

  it("rejects an empty or too long name", async () => {
    const board = await day();
    const id = columnNamed(board, "Hacer").id;

    expect(await calendar.createColumn(userId, "work", "  ")).toEqual({
      ok: false,
      error: "invalid_column_name",
    });
    expect(
      await calendar.renameColumn(userId, "work", id, "a".repeat(41)),
    ).toEqual({ ok: false, error: "invalid_column_name" });
  });

  it("rejects a ninth column", async () => {
    for (const name of ["4", "5", "6", "7", "8"]) {
      expect((await calendar.createColumn(userId, "work", name)).ok).toBe(true);
    }

    expect(await calendar.createColumn(userId, "work", "9")).toEqual({
      ok: false,
      error: "too_many_columns",
    });
    expect((await day()).columns).toHaveLength(8);
  });

  it("moves a column to the left or to the right", async () => {
    const board = await day();

    await calendar.moveColumn(
      userId,
      "work",
      columnNamed(board, "Virtual").id,
      "left",
    );

    expect((await day()).columns.map((column) => column.name)).toEqual([
      "Hacer",
      "Virtual",
      "Esperar en T3",
    ]);
  });

  it("sends the activities of a deleted column to the first one", async () => {
    const board = await day();
    const virtual = columnNamed(board, "Virtual").id;
    await create("Desplegar", { columnId: virtual });

    const result = await calendar.deleteColumn(userId, "work", virtual);

    expect(result.ok).toBe(true);
    const after = await day();
    expect(after.columns.map((column) => column.name)).toEqual([
      "Hacer",
      "Esperar en T3",
    ]);
    expect(titlesIn(after, "Hacer")).toEqual(["Desplegar"]);
  });

  it("never deletes the last column", async () => {
    const board = await day();
    const [first, second, third] = board.columns.map((column) => column.id);

    await calendar.deleteColumn(userId, "work", second as string);
    await calendar.deleteColumn(userId, "work", third as string);

    expect(
      await calendar.deleteColumn(userId, "work", first as string),
    ).toEqual({ ok: false, error: "last_column" });
    expect((await day()).columns).toHaveLength(1);
  });
});

describe("the columns of another account", () => {
  it("cannot be used or changed", async () => {
    const mine = await day();
    const otherUser = await createTestUser(db);
    const theirs = await day(today, otherUser);
    const theirColumn = columnNamed(theirs, "Virtual").id;
    await create("Mía");
    const key = keyOf(await day(), "Mía");

    expect(await create("Ajena", { columnId: theirColumn })).toEqual({
      ok: false,
      error: "not_found",
    });
    expect(
      await calendar.placeInColumn(
        userId,
        "work",
        key,
        { columnId: theirColumn, date: today },
        [key],
      ),
    ).toEqual({ ok: false, error: "not_found" });
    expect(
      await calendar.renameColumn(userId, "work", theirColumn, "Robada"),
    ).toEqual({ ok: false, error: "not_found" });
    expect(await calendar.deleteColumn(userId, "work", theirColumn)).toEqual({
      ok: false,
      error: "not_found",
    });
    expect(
      await calendar.moveColumn(userId, "work", theirColumn, "left"),
    ).toEqual({ ok: false, error: "not_found" });

    const after = await day(today, otherUser);
    expect(after.columns.map((column) => column.name)).toEqual([
      "Hacer",
      "Esperar en T3",
      "Virtual",
    ]);
    expect(mine.columns.map((column) => column.id)).not.toContain(theirColumn);
  });
});
