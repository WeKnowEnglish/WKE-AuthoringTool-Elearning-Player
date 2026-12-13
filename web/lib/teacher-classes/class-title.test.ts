import { describe, expect, it } from "vitest";
import {
  CLASS_TITLE_MAX_LENGTH,
  emptyClassHomeworkWarning,
  normalizeClassTitle,
} from "./class-title";

describe("normalizeClassTitle", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeClassTitle("  Grade 4   Blue  ")).toEqual({ ok: true, title: "Grade 4 Blue" });
  });

  it("rejects empty and non-string names", () => {
    expect(normalizeClassTitle("   ").ok).toBe(false);
    expect(normalizeClassTitle(undefined).ok).toBe(false);
    expect(normalizeClassTitle(42).ok).toBe(false);
  });

  it("enforces the database length limit", () => {
    expect(normalizeClassTitle("a".repeat(CLASS_TITLE_MAX_LENGTH)).ok).toBe(true);
    expect(normalizeClassTitle("a".repeat(CLASS_TITLE_MAX_LENGTH + 1)).ok).toBe(false);
  });
});

describe("emptyClassHomeworkWarning", () => {
  it("warns only for classes with no students", () => {
    expect(emptyClassHomeworkWarning(0)).toMatch(/no students yet/);
    expect(emptyClassHomeworkWarning(1)).toBeNull();
    expect(emptyClassHomeworkWarning(25)).toBeNull();
  });
});
