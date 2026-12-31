import { describe, expect, it } from "vitest";
import { APP_MODULES } from "@/shared/domain/preferences";
import { isCurrentSection, navigationFor } from "./navigation";

function labels(modules: Parameters<typeof navigationFor>[0]) {
  return navigationFor(modules).map((item) => item.label);
}

function calendarOf(modules: Parameters<typeof navigationFor>[0]) {
  return navigationFor(modules).find((item) => item.id === "calendar");
}

describe("the main menu", () => {
  it("shows only the today screen when every module is off", () => {
    expect(labels([])).toEqual(["Hoy"]);
  });

  it("shows every section when every module is on", () => {
    expect(labels(APP_MODULES)).toEqual([
      "Hoy",
      "Hábitos",
      "Calendario",
      "Notas",
      "Estudio",
      "Idiomas",
    ]);
  });

  it("hides a module that is off", () => {
    expect(labels(["habits", "notes"])).toEqual(["Hoy", "Hábitos", "Notas"]);
  });
});

describe("the calendar entry", () => {
  it("opens the personal calendar when it is on", () => {
    expect(calendarOf(["calendar_personal", "calendar_work"])?.href).toBe(
      "/calendario",
    );
    expect(calendarOf(["calendar_personal"])?.href).toBe("/calendario");
  });

  it("opens the work calendar when it is the only one on", () => {
    const calendar = calendarOf(["calendar_work"]);

    expect(calendar?.href).toBe("/calendario/trabajo");
    expect(calendar?.section).toBe("/calendario");
  });

  it("is hidden when both calendars are off", () => {
    expect(calendarOf(["habits"])).toBeUndefined();
  });
});

describe("the current section", () => {
  it("includes the pages inside it", () => {
    expect(isCurrentSection("/calendario/trabajo/dia", "/calendario")).toBe(
      true,
    );
    expect(isCurrentSection("/hoy", "/hoy")).toBe(true);
    expect(isCurrentSection("/habitos", "/hoy")).toBe(false);
    expect(isCurrentSection("/notas-viejas", "/notas")).toBe(false);
  });
});
