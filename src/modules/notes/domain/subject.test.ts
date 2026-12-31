import { describe, expect, it } from "vitest";
import {
  canAddSubject,
  MAX_SUBJECTS,
  normalizeSubjectName,
  SUBJECT_NAME_MAX_LENGTH,
} from "./subject";

describe("subject names", () => {
  it("keep the text without the spaces around it", () => {
    expect(normalizeSubjectName("  Cálculo I ")).toEqual({
      ok: true,
      value: "Cálculo I",
    });
  });

  it("are rejected when empty", () => {
    expect(normalizeSubjectName("  ")).toEqual({
      ok: false,
      error: "invalid_subject_name",
    });
  });

  it("are rejected over 80 characters", () => {
    expect(normalizeSubjectName("a".repeat(SUBJECT_NAME_MAX_LENGTH)).ok).toBe(
      true,
    );
    expect(
      normalizeSubjectName("a".repeat(SUBJECT_NAME_MAX_LENGTH + 1)).ok,
    ).toBe(false);
  });
});

describe("the number of subjects", () => {
  it("stops at fifty", () => {
    expect(canAddSubject(MAX_SUBJECTS - 1)).toBe(true);
    expect(canAddSubject(MAX_SUBJECTS)).toBe(false);
  });
});
