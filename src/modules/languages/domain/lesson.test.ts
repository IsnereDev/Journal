import { describe, expect, it } from "vitest";
import { isoDate } from "@/shared/domain/local-date";
import {
  LESSON_MAX_BYTES,
  type LessonSummary,
  lessonForToday,
  validateLesson,
} from "./lesson";

const today = isoDate("2026-12-02");

function aLesson(
  id: string,
  weekStart: string,
  options: { position?: number; completed?: string[] } = {},
): LessonSummary {
  return {
    id,
    title: `Clase ${id}`,
    weekStart: isoDate(weekStart),
    position: options.position ?? 0,
    completedDates: (options.completed ?? []).map(isoDate),
  };
}

describe("lessonForToday", () => {
  it("opens the lesson of the current week", () => {
    const lessons = [
      aLesson("old", "2026-11-23"),
      aLesson("current", "2026-11-30"),
    ];

    expect(lessonForToday(lessons, today)?.id).toBe("current");
  });

  it("opens the next pending lesson when the week has several", () => {
    const lessons = [
      aLesson("first", "2026-11-30", {
        position: 0,
        completed: ["2026-12-02"],
      }),
      aLesson("second", "2026-11-30", { position: 1 }),
    ];

    expect(lessonForToday(lessons, today)?.id).toBe("second");
  });

  it("reopens the first lesson once all of the week were done today", () => {
    const lessons = [
      aLesson("first", "2026-11-30", {
        position: 0,
        completed: ["2026-12-02"],
      }),
      aLesson("second", "2026-11-30", {
        position: 1,
        completed: ["2026-12-02"],
      }),
    ];

    expect(lessonForToday(lessons, today)?.id).toBe("first");
  });

  it("falls back to the most recent lesson when this week has none", () => {
    const lessons = [
      aLesson("older", "2026-11-09"),
      aLesson("recent", "2026-11-23"),
    ];

    expect(lessonForToday(lessons, today)?.id).toBe("recent");
  });

  it("does not open a lesson scheduled for a future week", () => {
    expect(lessonForToday([aLesson("future", "2026-12-07")], today)).toBeNull();
  });

  it("has nothing to open without lessons", () => {
    expect(lessonForToday([], today)).toBeNull();
  });
});

describe("validateLesson", () => {
  it("accepts a lesson and trims its title", () => {
    expect(validateLesson({ title: " Week 12 ", html: "<h1>Hi</h1>" })).toEqual(
      {
        ok: true,
        value: { title: "Week 12", html: "<h1>Hi</h1>" },
      },
    );
  });

  it("rejects a blank title", () => {
    expect(validateLesson({ title: " ", html: "<p>x</p>" })).toEqual({
      ok: false,
      error: "invalid_title",
    });
  });

  it("rejects an empty file", () => {
    expect(validateLesson({ title: "Week 12", html: "  \n" })).toEqual({
      ok: false,
      error: "empty_content",
    });
  });

  it("rejects a file above the size limit", () => {
    const html = "x".repeat(LESSON_MAX_BYTES + 1);

    expect(validateLesson({ title: "Week 12", html })).toEqual({
      ok: false,
      error: "content_too_large",
    });
  });
});
