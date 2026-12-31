import { describe, expect, it } from "vitest";
import {
  APP_MODULES,
  isAppModule,
  isBackground,
  preferencesFrom,
  withModule,
} from "./preferences";

describe("preferences of an account", () => {
  it("start with every module off and the office background", () => {
    expect(preferencesFrom(null)).toEqual({
      modules: [],
      background: "office",
    });
  });

  it("keep what was stored, in the order of the app", () => {
    expect(
      preferencesFrom({ modules: ["notes", "habits"], background: "loft" }),
    ).toEqual({ modules: ["habits", "notes"], background: "loft" });
  });

  it("ignore a module or a background that no longer exists", () => {
    expect(
      preferencesFrom({ modules: ["notes", "gone"], background: "beach" }),
    ).toEqual({ modules: ["notes"], background: "office" });
  });
});

describe("turning a module on or off", () => {
  it("adds it once", () => {
    expect(withModule(["notes"], "habits", true)).toEqual(["habits", "notes"]);
    expect(withModule(["notes"], "notes", true)).toEqual(["notes"]);
  });

  it("removes it", () => {
    expect(withModule(["habits", "notes"], "habits", false)).toEqual(["notes"]);
    expect(withModule([], "habits", false)).toEqual([]);
  });
});

describe("known values", () => {
  it("are the six modules and the two backgrounds", () => {
    expect(APP_MODULES).toEqual([
      "habits",
      "calendar_personal",
      "calendar_work",
      "notes",
      "study",
      "languages",
    ]);
    expect(isAppModule("notes")).toBe(true);
    expect(isAppModule("admin")).toBe(false);
    expect(isBackground("loft")).toBe(true);
    expect(isBackground("office")).toBe(true);
    expect(isBackground("beach")).toBe(false);
  });
});
