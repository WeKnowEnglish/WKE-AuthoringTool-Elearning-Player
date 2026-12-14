import { describe, expect, it } from "vitest";
import { CORE_MODULE_IDS } from "@/lib/activity-builder/core-modules/types";
import {
  COMPILE_FORMAT_CARD_META,
  buildCompileFormatCards,
  compileCtaLabel,
  compileFormatCardMeta,
  compileResultToast,
  toggleCompileFormatSelection,
} from "@/lib/teacher-ui/compile-format-cards";

describe("compile format card metadata", () => {
  it("describes every core module in one short, student-focused line", () => {
    for (const id of CORE_MODULE_IDS) {
      const meta = COMPILE_FORMAT_CARD_META[id];
      expect(meta.title.length).toBeGreaterThan(0);
      expect(meta.description.startsWith("Students ")).toBe(true);
      expect(meta.description.length).toBeLessThanOrEqual(70);
    }
  });

  it("falls back gracefully for unknown formats", () => {
    expect(compileFormatCardMeta("picture_hunt", "Picture hunt").title).toBe("Picture hunt");
    expect(compileFormatCardMeta("picture_hunt").title).toBe("picture hunt");
  });

  it("builds cards in option order with selection state", () => {
    const cards = buildCompileFormatCards(
      [
        { format: "multiple_choice", label: "Multiple choice" },
        { format: "flashcards", label: "Flashcards" },
        { format: "true_false", label: "True / false" },
      ],
      ["true_false", "multiple_choice"],
    );
    expect(cards.map((c) => [c.format, c.selected])).toEqual([
      ["multiple_choice", true],
      ["flashcards", false],
      ["true_false", true],
    ]);
    expect(cards[1].icon).toBe("cards");
  });
});

describe("compile format selection", () => {
  it("toggles on and off", () => {
    expect(toggleCompileFormatSelection(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleCompileFormatSelection(["a", "b"], "a")).toEqual(["b"]);
  });

  it("keeps display order when given", () => {
    expect(toggleCompileFormatSelection(["c"], "a", ["a", "b", "c"])).toEqual(["a", "c"]);
  });
});

describe("compile copy", () => {
  it("labels the primary button with a count", () => {
    expect(compileCtaLabel(0)).toBe("Choose at least one activity");
    expect(compileCtaLabel(1)).toBe("Create 1 activity");
    expect(compileCtaLabel(3)).toBe("Create 3 activities");
    expect(compileCtaLabel(3, true)).toBe("Creating 3 activities…");
  });

  it("summarises results for a toast", () => {
    expect(compileResultToast(3)).toBe("3 activities created");
    expect(compileResultToast(1, 2)).toBe("1 activity created · 2 words skipped");
    expect(compileResultToast(0)).toBe("No activities were created");
  });
});
