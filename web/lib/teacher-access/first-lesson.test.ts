import { describe, expect, it } from "vitest";
import type { WkeLibraryItemSummary } from "@/lib/wke-library/types";
import { selectFirstLessonActivities } from "./first-lesson";
const item = (overrides: Record<string, unknown> = {}) =>
  ({
    id: "routines",
    status: "pending",
    betaAvailable: true,
    format: "multiple_choice",
    catalog: { collectionId: "routines", stage: "recognize" },
    ...overrides,
  }) as WkeLibraryItemSummary;
describe("first lesson uses actual available material", () => {
  it("matches topic, teaching stage and supported format", () => {
    const chosen = item();
    const result = selectFirstLessonActivities([
      item({ catalog: { collectionId: "colours", stage: "recognize" } }),
      item({ format: "listen_and_choose" }),
      chosen,
    ]);
    expect(result.check).toBe(chosen);
    expect(result.learn).toBeUndefined();
    expect(result.audioUnderReview).toBe(true);
  });
  it("does not recommend private drafts, rejected or retired work", () => {
    for (const status of ["draft", "pending", "rejected", "retired"]) {
      expect(
        selectFirstLessonActivities([item({ status, betaAvailable: false })])
          .check,
      ).toBeUndefined();
    }
  });
  it("does not invent activities when a collection is unavailable", () => {
    expect(selectFirstLessonActivities([])).toEqual({
      learn: undefined,
      check: undefined,
      extend: undefined,
      audioUnderReview: false,
    });
  });
});
