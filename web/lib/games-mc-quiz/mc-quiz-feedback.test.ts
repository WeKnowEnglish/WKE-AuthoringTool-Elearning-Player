import { describe, expect, it } from "vitest";
import {
  PICTURELESS_LISTEN_PROMPT,
  findMcQuizPosition,
  isPictureDependentPrompt,
  mcQuizAnswerState,
  mcQuizNextLabel,
  mcQuizOptionVisual,
  mcQuizProgressLabel,
  mcQuizScreenSignature,
  mcQuizStatusText,
  resolveMcQuizPrompt,
} from "@/lib/games-mc-quiz/mc-quiz-feedback";

describe("isPictureDependentPrompt", () => {
  it("flags prompts that point at a picture", () => {
    expect(isPictureDependentPrompt("What is this?")).toBe(true);
    expect(isPictureDependentPrompt("What's this?")).toBe(true);
    expect(isPictureDependentPrompt("what are these")).toBe(true);
    expect(isPictureDependentPrompt("Look at the picture. Choose the word.")).toBe(true);
  });

  it("does not flag self-contained prompts", () => {
    expect(isPictureDependentPrompt('Which word means "a room where you cook"?')).toBe(false);
    expect(isPictureDependentPrompt("Choose the best answer.")).toBe(false);
    expect(isPictureDependentPrompt("")).toBe(false);
  });
});

describe("resolveMcQuizPrompt", () => {
  it("keeps the prompt when a picture is present", () => {
    expect(resolveMcQuizPrompt({ question: "What is this?", imageUrl: "/a.png" })).toEqual({
      question: "What is this?",
      listenForAnswer: false,
    });
  });

  it("falls back to a listening prompt when the picture is missing", () => {
    expect(resolveMcQuizPrompt({ question: "What is this?", imageUrl: "  " })).toEqual({
      question: PICTURELESS_LISTEN_PROMPT,
      listenForAnswer: true,
    });
    expect(resolveMcQuizPrompt({ question: "What is this?" }).listenForAnswer).toBe(true);
  });

  it("leaves text prompts alone without a picture", () => {
    expect(resolveMcQuizPrompt({ question: "Which one is a fruit?" })).toEqual({
      question: "Which one is a fruit?",
      listenForAnswer: false,
    });
  });
});

describe("answer feedback", () => {
  it("derives the answer state", () => {
    expect(mcQuizAnswerState({ passed: false, selectedOptionId: null, correctOptionId: "a" })).toBe("idle");
    expect(mcQuizAnswerState({ passed: false, selectedOptionId: "b", correctOptionId: "a" })).toBe("wrong");
    expect(mcQuizAnswerState({ passed: false, selectedOptionId: "a", correctOptionId: "a" })).toBe("correct");
    // Revisiting an already-passed screen shows it as solved.
    expect(mcQuizAnswerState({ passed: true, selectedOptionId: null, correctOptionId: "a" })).toBe("correct");
  });

  it("marks the correct option, wrong picks, and dims the rest once solved", () => {
    const base = { correctOptionId: "a", answerState: "correct" as const, wrongOptionIds: ["b"] };
    expect(mcQuizOptionVisual({ ...base, optionId: "a" })).toBe("correct");
    expect(mcQuizOptionVisual({ ...base, optionId: "b" })).toBe("wrong");
    expect(mcQuizOptionVisual({ ...base, optionId: "c" })).toBe("dimmed");
  });

  it("keeps wrong picks marked while the learner retries", () => {
    const base = { correctOptionId: "a", answerState: "wrong" as const, wrongOptionIds: ["b"] };
    expect(mcQuizOptionVisual({ ...base, optionId: "b" })).toBe("wrong");
    expect(mcQuizOptionVisual({ ...base, optionId: "a" })).toBe("idle");
    expect(mcQuizOptionVisual({ ...base, optionId: "c" })).toBe("idle");
  });

  it("produces clear status text", () => {
    expect(mcQuizStatusText({ answerState: "correct", correctLabel: "kitchen" })).toBe(
      'Correct! The answer is "kitchen".',
    );
    expect(
      mcQuizStatusText({ answerState: "wrong", correctLabel: "kitchen", lastWrongLabel: "sofa" }),
    ).toContain("Try again");
    expect(mcQuizStatusText({ answerState: "idle", correctLabel: "kitchen" })).toBe("");
  });
});

describe("question progress and Next label", () => {
  const screens = [0, 1, 2].map((i) => ({
    question: "What is this?",
    image_url: `/img-${i}.png`,
    correct_option_id: "a",
    options: [
      { id: "a", label: `word-${i}` },
      { id: "b", label: "other" },
    ],
  }));
  const signatures = screens.map(mcQuizScreenSignature);

  it("finds the position of a screen and labels the last one Finish", () => {
    const first = findMcQuizPosition(signatures, mcQuizScreenSignature(screens[0]!));
    const last = findMcQuizPosition(signatures, mcQuizScreenSignature(screens[2]!));
    expect(first).toEqual({ index: 0, total: 3 });
    expect(mcQuizNextLabel(first)).toBe("Next question");
    expect(mcQuizNextLabel(last)).toBe("Finish");
    expect(mcQuizProgressLabel(first)).toBe("Question 1 of 3");
  });

  it("defaults to Next question when the position is unknown", () => {
    expect(findMcQuizPosition(undefined, "x")).toBeNull();
    expect(findMcQuizPosition(signatures, "missing")).toBeNull();
    expect(mcQuizNextLabel(null)).toBe("Next question");
    expect(mcQuizProgressLabel(null)).toBeNull();
  });
});
