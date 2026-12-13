import { describe, expect, it } from "vitest";
import { buildBetaQuickQuiz, SAMPLE_BETA_QUIZ } from "./quick-quiz";
import { parseGamesMcQuizLessonPlayerPack } from "@/lib/games-mc-quiz/parse-games-pack";
import { mcQuizPayloadSchema } from "@/lib/lesson-schemas";

describe("beta quick quiz authoring", () => {
  it("exports a real activity pack accepted by the existing lesson parsers", () => {
    const result = buildBetaQuickQuiz(SAMPLE_BETA_QUIZ, "test-quiz");
    expect(parseGamesMcQuizLessonPlayerPack(result.pack).screens).toHaveLength(5);
    for (const screen of result.pack.screens) expect(mcQuizPayloadSchema.safeParse(screen).success).toBe(true);
    expect(result.authoring.educationalIntent.objective).toBe(SAMPLE_BETA_QUIZ.objective);
    for (const screen of result.pack.screens) expect(screen.options.some((option) => option.id === screen.correct_option_id)).toBe(true);
  });
  it("rejects empty objectives, invalid answers, and indistinguishable answer choices", () => {
    for (const input of [
      { ...SAMPLE_BETA_QUIZ, objective: "" },
      { ...SAMPLE_BETA_QUIZ, questions: [] },
      { ...SAMPLE_BETA_QUIZ, questions: [{ ...SAMPLE_BETA_QUIZ.questions[0], correctIndex: 8 }] },
      { ...SAMPLE_BETA_QUIZ, questions: [{ question: "Which word?", options: ["bread", "Bread", "milk"], correctIndex: 0 }] },
    ]) expect(() => buildBetaQuickQuiz(input, "test")).toThrow();
  });
  it("limits the simple editor to ten questions", () => {
    expect(() => buildBetaQuickQuiz({ ...SAMPLE_BETA_QUIZ, questions: Array(11).fill(SAMPLE_BETA_QUIZ.questions[0]) }, "test")).toThrow();
  });
});
