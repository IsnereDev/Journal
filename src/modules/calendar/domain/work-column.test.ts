import { describe, expect, it } from "vitest";
import {
  canAddColumn,
  DEFAULT_COLUMN_NAMES,
  MAX_COLUMNS,
  normalizeColumnName,
  reorderedColumnIds,
} from "./work-column";

describe("column names", () => {
  it("keep the text without the spaces around it", () => {
    expect(normalizeColumnName("  Esperar en T3 ")).toEqual({
      ok: true,
      value: "Esperar en T3",
    });
  });

  it("are rejected when empty", () => {
    expect(normalizeColumnName("   ")).toEqual({
      ok: false,
      error: "invalid_column_name",
    });
  });

  it("are rejected over 40 characters", () => {
    expect(normalizeColumnName("a".repeat(40)).ok).toBe(true);
    expect(normalizeColumnName("a".repeat(41)).ok).toBe(false);
  });
});

describe("the starting columns", () => {
  it("are Hacer, Esperar en T3 and Virtual", () => {
    expect(DEFAULT_COLUMN_NAMES).toEqual(["Hacer", "Esperar en T3", "Virtual"]);
  });
});

describe("the number of columns", () => {
  it("stops at eight", () => {
    expect(canAddColumn(MAX_COLUMNS - 1)).toBe(true);
    expect(canAddColumn(MAX_COLUMNS)).toBe(false);
  });
});

describe("moving a column", () => {
  const ids = ["a", "b", "c"];

  it("swaps it with its neighbour", () => {
    expect(reorderedColumnIds(ids, "b", "left")).toEqual(["b", "a", "c"]);
    expect(reorderedColumnIds(ids, "b", "right")).toEqual(["a", "c", "b"]);
  });

  it("leaves the order alone at the edges", () => {
    expect(reorderedColumnIds(ids, "a", "left")).toEqual(ids);
    expect(reorderedColumnIds(ids, "c", "right")).toEqual(ids);
  });

  it("leaves the order alone for an unknown column", () => {
    expect(reorderedColumnIds(ids, "z", "left")).toEqual(ids);
  });
});
