import { describe, expect, it } from "vitest";
import { QUIZ_FORMATS } from "@/lib/activity-builder/games/quiz-builder-session";
import {
  QUIZ_TYPE_DESCRIPTIONS,
  groupQuizFormats,
  quizCreateButtonLabels,
} from "@/lib/teacher-ui/quiz-type-picker";

describe("quiz type picker", () => {
  it("puts Multiple choice and True / false first as recommended", () => {
    const { recommended, more } = groupQuizFormats(QUIZ_FORMATS);
    expect(recommended.map((row) => row.format)).toEqual(["multiple_choice", "true_false"]);
    expect(recommended.length + more.length).toBe(QUIZ_FORMATS.length);
    expect(more.some((row) => row.format === "multiple_choice")).toBe(false);
  });
  it("has a one-line teacher description for every quiz type", () => {
    for (const row of QUIZ_FORMATS) {
      expect(QUIZ_TYPE_DESCRIPTIONS[row.format], row.format).toBeTruthy();
      expect(QUIZ_TYPE_DESCRIPTIONS[row.format]!.length).toBeLessThan(80);
    }
  });
  it("labels create buttons in plain English", () => {
    expect(quizCreateButtonLabels(1).separate).toBe("Create quiz");
    expect(quizCreateButtonLabels(3).separate).toBe("Create 3 separate quizzes");
    expect(quizCreateButtonLabels(3).combined).toBe("Combine into one quiz");
    expect(quizCreateButtonLabels(1).separateTitle).toMatch(/My Activities/);
  });
});
