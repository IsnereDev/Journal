import { describe, expect, it } from "vitest";
import {
  ITEMS_PER_NOTE,
  NOTE_BODY_MAX_LENGTH,
  NOTE_ITEM_MAX_LENGTH,
  normalizeNote,
} from "./note";

function task(text: string, completed = false) {
  return { text, completed };
}

describe("normalizeNote", () => {
  it("trims the title and the end of the text", () => {
    expect(
      normalizeNote({
        title: "  Ideas  ",
        body: "Uno\n  dos  \n\n",
        items: [],
      }),
    ).toEqual({
      ok: true,
      value: { title: "Ideas", body: "Uno\n  dos", items: [] },
    });
  });

  it("accepts a note with only text", () => {
    expect(normalizeNote({ title: "", body: "Algo", items: [] }).ok).toBe(true);
  });

  it("rejects a title longer than 120 characters", () => {
    expect(
      normalizeNote({ title: "a".repeat(121), body: "", items: [] }),
    ).toEqual({
      ok: false,
      error: "invalid_title",
    });
  });

  it("rejects a text that is too long", () => {
    expect(
      normalizeNote({
        title: "",
        body: "a".repeat(NOTE_BODY_MAX_LENGTH + 1),
        items: [],
      }),
    ).toEqual({ ok: false, error: "body_too_long" });
  });
});

describe("the task list of a note", () => {
  it("keeps the tasks in order, with their marks", () => {
    expect(
      normalizeNote({
        title: "Mercado",
        body: "Para el sábado",
        items: [task("  Frutas "), task("Café", true)],
      }),
    ).toEqual({
      ok: true,
      value: {
        title: "Mercado",
        body: "Para el sábado",
        items: [task("Frutas"), task("Café", true)],
      },
    });
  });

  it("drops the empty tasks", () => {
    const result = normalizeNote({
      title: "",
      body: "",
      items: [task("  "), task("Pan"), task("")],
    });

    expect(result).toEqual({
      ok: true,
      value: { title: "", body: "", items: [task("Pan")] },
    });
  });

  it("rejects a task longer than 200 characters", () => {
    const longest = "a".repeat(NOTE_ITEM_MAX_LENGTH);

    expect(
      normalizeNote({ title: "", body: "", items: [task(longest)] }).ok,
    ).toBe(true);
    expect(
      normalizeNote({ title: "", body: "", items: [task(`${longest}a`)] }),
    ).toEqual({ ok: false, error: "invalid_item" });
  });

  it("rejects more than 100 tasks", () => {
    const many = (count: number) =>
      Array.from({ length: count }, (_, index) => task(`Tarea ${index}`));

    expect(
      normalizeNote({ title: "", body: "", items: many(ITEMS_PER_NOTE) }).ok,
    ).toBe(true);
    expect(
      normalizeNote({ title: "", body: "", items: many(ITEMS_PER_NOTE + 1) }),
    ).toEqual({ ok: false, error: "too_many_items" });
  });
});
