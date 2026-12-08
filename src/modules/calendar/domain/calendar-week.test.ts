import { describe, expect, it } from "vitest";
import { isoDate, weekOf } from "@/shared/domain/local-date";
import {
  type Activity,
  isOverdue,
  normalizeContent,
  type Series,
} from "./activity";
import {
  anActivity,
  aSeries,
  FIXTURE_ACTIVITY_ID,
  FIXTURE_SERIES_ID,
} from "./calendar.fixtures";
import { buildCalendarWeek } from "./calendar-week";
import { activityKey, occurrenceKey, parseItemKey } from "./item-key";

const today = isoDate("2026-12-02");
const dates = weekOf(today);

function build(activities: Activity[], series: Series[] = []) {
  return buildCalendarWeek({ dates, today, activities, series });
}

function titlesOn(week: ReturnType<typeof build>, date: string) {
  return week.days
    .find((day) => day.date === date)
    ?.items.map((item) => item.title);
}

describe("recurring activities", () => {
  it("appear on their own in every week without being created", () => {
    const week = build([], [aSeries()]);

    expect(titlesOn(week, "2026-11-30")).toEqual(["Boxeo"]);
    expect(titlesOn(week, "2026-12-01")).toEqual([]);
    expect(titlesOn(week, "2026-12-02")).toEqual(["Boxeo"]);
    expect(titlesOn(week, "2026-12-04")).toEqual(["Boxeo"]);
  });

  it("keep a separate state for each occurrence", () => {
    const mondayDone = anActivity({
      title: "Boxeo",
      date: "2026-11-30",
      seriesId: FIXTURE_SERIES_ID,
      occurrenceDate: "2026-11-30",
      completed: true,
    });

    const week = build([mondayDone], [aSeries()]);

    expect(week.days[0]?.items[0]?.completed).toBe(true);
    expect(week.days[2]?.items[0]?.completed).toBe(false);
    expect(week.days[0]?.items).toHaveLength(1);
  });

  it("show a moved occurrence only on its new day", () => {
    const moved = anActivity({
      title: "Boxeo",
      date: "2026-12-03",
      seriesId: FIXTURE_SERIES_ID,
      occurrenceDate: "2026-12-02",
    });

    const week = build([moved], [aSeries()]);

    expect(titlesOn(week, "2026-12-02")).toEqual([]);
    expect(titlesOn(week, "2026-12-03")).toEqual(["Boxeo"]);
  });

  it("hide an occurrence that was deleted on its own", () => {
    const cancelled = anActivity({
      title: "Boxeo",
      date: "2026-12-02",
      seriesId: FIXTURE_SERIES_ID,
      occurrenceDate: "2026-12-02",
      cancelled: true,
    });

    const week = build([cancelled], [aSeries()]);

    expect(titlesOn(week, "2026-12-02")).toEqual([]);
    expect(titlesOn(week, "2026-12-04")).toEqual(["Boxeo"]);
  });

  it("start each occurrence with the series subtasks unchecked", () => {
    const week = build([], [aSeries({ subtaskTitles: ["Guantes", "Vendas"] })]);

    expect(week.days[0]?.items[0]?.subtasks).toEqual([
      { title: "Guantes", position: 0, completed: false },
      { title: "Vendas", position: 1, completed: false },
    ]);
  });

  it("stay on their day as not done instead of becoming overdue", () => {
    const week = build([], [aSeries()]);

    expect(week.overdue).toEqual([]);
    expect(week.days[0]?.items[0]?.completed).toBe(false);
  });
});

describe("overdue activities", () => {
  it("move a unique unfinished activity out of its past day", () => {
    const pending = anActivity({ title: "Pagar luz", date: "2026-11-30" });

    const week = build([pending]);

    expect(titlesOn(week, "2026-11-30")).toEqual([]);
    expect(week.overdue.map((item) => item.title)).toEqual(["Pagar luz"]);
    expect(week.overdue[0]?.date).toBe("2026-11-30");
  });

  it("keep a finished past activity on its day", () => {
    const done = anActivity({ date: "2026-11-30", completed: true });

    const week = build([done]);

    expect(week.overdue).toEqual([]);
    expect(week.days[0]?.items).toHaveLength(1);
  });

  it("do not include today's or future activities", () => {
    const week = build([
      anActivity({
        id: "00000000-0000-7000-8000-000000000001",
        date: "2026-12-02",
      }),
      anActivity({
        id: "00000000-0000-7000-8000-000000000002",
        date: "2026-12-05",
      }),
    ]);

    expect(week.overdue).toEqual([]);
  });

  it("list the oldest first", () => {
    const week = build([
      anActivity({
        id: "00000000-0000-7000-8000-000000000001",
        title: "Reciente",
        date: "2026-12-01",
      }),
      anActivity({
        id: "00000000-0000-7000-8000-000000000002",
        title: "Vieja",
        date: "2026-10-15",
      }),
    ]);

    expect(week.overdue.map((item) => item.title)).toEqual([
      "Vieja",
      "Reciente",
    ]);
  });

  it("recognise an overdue activity", () => {
    expect(isOverdue(anActivity({ date: "2026-12-01" }), today)).toBe(true);
    expect(isOverdue(anActivity({ date: null }), today)).toBe(false);
  });
});

describe("undated activities", () => {
  it("stay in their own tray and never become overdue", () => {
    const someday = anActivity({ title: "Algún día", date: null });

    const week = build([someday]);

    expect(week.undated.map((item) => item.title)).toEqual(["Algún día"]);
    expect(week.overdue).toEqual([]);
  });
});

describe("order within a day", () => {
  const first = "00000000-0000-7000-8000-000000000001";
  const second = "00000000-0000-7000-8000-000000000002";
  const third = "00000000-0000-7000-8000-000000000003";

  it("puts timed activities first by hour, then the rest by creation", () => {
    const week = build([
      anActivity({
        id: first,
        title: "Sin hora",
        createdAt: "2026-11-01T08:00:00.000Z",
      }),
      anActivity({ id: second, title: "Tarde", startTime: "18:00" }),
      anActivity({ id: third, title: "Mañana", startTime: "08:00" }),
    ]);

    expect(titlesOn(week, "2026-12-02")).toEqual([
      "Mañana",
      "Tarde",
      "Sin hora",
    ]);
  });

  it("respects a manual order and sends new cards to the end", () => {
    const week = build([
      anActivity({ id: first, title: "Segunda", position: 1 }),
      anActivity({ id: second, title: "Nueva", startTime: "07:00" }),
      anActivity({ id: third, title: "Primera", position: 0 }),
    ]);

    expect(titlesOn(week, "2026-12-02")).toEqual([
      "Primera",
      "Segunda",
      "Nueva",
    ]);
  });
});

describe("item keys", () => {
  it("round-trip an activity key", () => {
    expect(parseItemKey(activityKey(FIXTURE_ACTIVITY_ID))).toEqual({
      kind: "activity",
      activityId: FIXTURE_ACTIVITY_ID,
    });
  });

  it("round-trip an occurrence key", () => {
    const key = occurrenceKey(FIXTURE_SERIES_ID, isoDate("2026-12-02"));

    expect(parseItemKey(key)).toEqual({
      kind: "occurrence",
      seriesId: FIXTURE_SERIES_ID,
      date: "2026-12-02",
    });
  });

  it("reject malformed keys", () => {
    expect(parseItemKey("a:not-a-uuid")).toBeNull();
    expect(parseItemKey(`s:${FIXTURE_SERIES_ID}:2026-02-30`)).toBeNull();
    expect(parseItemKey(`s:${FIXTURE_SERIES_ID}`)).toBeNull();
    expect(parseItemKey(`x:${FIXTURE_SERIES_ID}`)).toBeNull();
    expect(parseItemKey(`a:${FIXTURE_ACTIVITY_ID}:extra:more`)).toBeNull();
    expect(parseItemKey("")).toBeNull();
  });
});

describe("normalizeContent", () => {
  const content = {
    title: "  Boxeo ",
    icon: null,
    color: null,
    notes: "  ",
    importance: null,
    startTime: "18:00:00",
    endTime: "19:00",
  };

  it("trims text and shortens times to hours and minutes", () => {
    expect(normalizeContent(content)).toEqual({
      ok: true,
      value: {
        title: "Boxeo",
        icon: null,
        color: null,
        notes: null,
        importance: null,
        startTime: "18:00",
        endTime: "19:00",
      },
    });
  });

  it("rejects a blank title", () => {
    expect(normalizeContent({ ...content, title: " " })).toEqual({
      ok: false,
      error: "invalid_title",
    });
  });

  it("rejects an end time that is not after the start", () => {
    const sameTime = { ...content, endTime: "18:00" };
    const noStart = { ...content, startTime: null };
    const garbage = { ...content, startTime: "25:99" };
    const garbageEnd = { ...content, endTime: "9pm" };

    for (const invalid of [sameTime, noStart, garbage, garbageEnd]) {
      expect(normalizeContent(invalid)).toEqual({
        ok: false,
        error: "invalid_time",
      });
    }
  });

  it("keeps an icon and a color from the catalog", () => {
    const result = normalizeContent({
      ...content,
      icon: "boxing-glove",
      color: "red",
    });

    expect(result).toMatchObject({
      ok: true,
      value: { icon: "boxing-glove", color: "red" },
    });
  });

  it("rejects an icon or a color outside the catalog", () => {
    expect(normalizeContent({ ...content, icon: "🥊" })).toEqual({
      ok: false,
      error: "invalid_style",
    });
    expect(normalizeContent({ ...content, color: "#ff0000" })).toEqual({
      ok: false,
      error: "invalid_style",
    });
  });

  it("accepts an activity without any time", () => {
    const result = normalizeContent({
      ...content,
      startTime: null,
      endTime: "",
    });

    expect(result.ok).toBe(true);
  });
});

describe("an empty week", () => {
  it("is returned when there are no dates", () => {
    expect(
      buildCalendarWeek({ dates: [], today, activities: [], series: [] }),
    ).toEqual({ days: [], overdue: [], undated: [] });
  });
});
