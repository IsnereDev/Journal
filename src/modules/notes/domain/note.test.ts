import { describe, expect, it } from "vitest";
import { NOTE_BODY_MAX_LENGTH, normalizeNote } from "./note";

describe("normalizeNote", () => {
  it("trims the title and the end of the text", () => {
    expect(
      normalizeNote({ title: "  Ideas  ", body: "Uno\n  dos  \n\n" }),
    ).toEqual({
      ok: true,
      value: { title: "Ideas", body: "Uno\n  dos" },
    });
  });

  it("accepts a note with only text", () => {
    expect(normalizeNote({ title: "", body: "Algo" }).ok).toBe(true);
  });

  it("rejects a title longer than 120 characters", () => {
    expect(normalizeNote({ title: "a".repeat(121), body: "" })).toEqual({
      ok: false,
      error: "invalid_title",
    });
  });

  it("rejects a text that is too long", () => {
    expect(
      normalizeNote({ title: "", body: "a".repeat(NOTE_BODY_MAX_LENGTH + 1) }),
    ).toEqual({ ok: false, error: "body_too_long" });
  });
});
