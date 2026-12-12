/**
 * Pure helpers for the multiple-choice quiz screen (McQuizView): answer feedback,
 * Next/Finish labelling, question progress, and the picture-less prompt fallback.
 * Kept framework-free so they can be unit tested in the node vitest environment.
 */

export type McQuizOptionLike = { id: string; label: string };

export type McQuizAnswerState = "idle" | "correct" | "wrong";

export type McQuizOptionVisual = "idle" | "correct" | "wrong" | "dimmed";

/** Prompts that only make sense when a picture is shown next to them. */
const PICTURE_DEPENDENT_PROMPT_PATTERNS: RegExp[] = [
  /^\s*what\s*(?:is|'s|\u2019s)\s+(?:this|that|it)\b/i,
  /^\s*what\s+are\s+(?:these|those|they)\b/i,
  /^\s*who\s*(?:is|'s|\u2019s)\s+(?:this|that)\b/i,
  /\b(?:look\s+at|in|see)\s+the\s+(?:picture|photo|image)\b/i,
  /\bwhich\s+word\s+(?:matches|goes\s+with)\s+the\s+(?:picture|photo|image)\b/i,
  /\bwhat\s+do\s+you\s+see\b/i,
];

/** True when the question text points at a picture ("What is this?", "Look at the picture…"). */
export function isPictureDependentPrompt(question: string | null | undefined): boolean {
  const text = (question ?? "").trim();
  if (!text) return false;
  return PICTURE_DEPENDENT_PROMPT_PATTERNS.some((re) => re.test(text));
}

export const PICTURELESS_LISTEN_PROMPT = "Listen and choose the word you hear.";

export type ResolvedMcQuizPrompt = {
  /** Question text to show the learner. */
  question: string;
  /**
   * True when the original prompt needed a missing picture: the screen should offer a
   * Listen button that speaks the correct answer so the item is still answerable.
   */
  listenForAnswer: boolean;
};

/**
 * Never show an unanswerable "What is this?" card. When a picture-dependent prompt has no
 * image, fall back to a listening prompt (the player speaks the correct word).
 */
export function resolveMcQuizPrompt(input: {
  question: string;
  imageUrl?: string | null;
}): ResolvedMcQuizPrompt {
  const hasImage = Boolean(input.imageUrl?.trim());
  if (!hasImage && isPictureDependentPrompt(input.question)) {
    return { question: PICTURELESS_LISTEN_PROMPT, listenForAnswer: true };
  }
  return { question: input.question, listenForAnswer: false };
}

/** Overall answer state for the current question. */
export function mcQuizAnswerState(input: {
  passed: boolean;
  selectedOptionId: string | null;
  correctOptionId: string;
}): McQuizAnswerState {
  if (input.passed) return "correct";
  if (!input.selectedOptionId) return "idle";
  return input.selectedOptionId === input.correctOptionId ? "correct" : "wrong";
}

/** Visual treatment for one option button. */
export function mcQuizOptionVisual(input: {
  optionId: string;
  correctOptionId: string;
  answerState: McQuizAnswerState;
  /** Wrong picks so far on this question (they stay marked until solved). */
  wrongOptionIds: readonly string[];
}): McQuizOptionVisual {
  const { optionId, correctOptionId, answerState, wrongOptionIds } = input;
  if (answerState === "correct") {
    if (optionId === correctOptionId) return "correct";
    return wrongOptionIds.includes(optionId) ? "wrong" : "dimmed";
  }
  if (wrongOptionIds.includes(optionId)) return "wrong";
  return "idle";
}

/** Short, screen-reader friendly status text for the live region. */
export function mcQuizStatusText(input: {
  answerState: McQuizAnswerState;
  correctLabel: string | null;
  lastWrongLabel?: string | null;
}): string {
  if (input.answerState === "correct") {
    return input.correctLabel ? `Correct! The answer is "${input.correctLabel}".` : "Correct!";
  }
  if (input.answerState === "wrong") {
    return input.lastWrongLabel
      ? `Not quite \u2014 "${input.lastWrongLabel}" is not right. Try again.`
      : "Not quite \u2014 try again.";
  }
  return "";
}

export type McQuizPosition = { index: number; total: number };

/** Stable signature of an mc_quiz screen, used to find its place in a quiz sequence. */
export function mcQuizScreenSignature(screen: {
  question: string;
  image_url?: string | null;
  correct_option_id: string;
  options: readonly McQuizOptionLike[];
}): string {
  return JSON.stringify([
    screen.question,
    screen.image_url?.trim() ?? "",
    screen.correct_option_id,
    screen.options.map((option) => [option.id, option.label]),
  ]);
}

/** Position of a screen within an ordered list of signatures, or null when unknown. */
export function findMcQuizPosition(
  signatures: readonly string[] | null | undefined,
  signature: string,
): McQuizPosition | null {
  if (!signatures || signatures.length === 0) return null;
  const index = signatures.indexOf(signature);
  if (index < 0) return null;
  return { index, total: signatures.length };
}

/** Label for the primary advance button shown after a correct answer. */
export function mcQuizNextLabel(position: McQuizPosition | null): string {
  if (!position) return "Next question";
  return position.index >= position.total - 1 ? "Finish" : "Next question";
}

/** "Question 2 of 10" (or null when the position is unknown). */
export function mcQuizProgressLabel(position: McQuizPosition | null): string | null {
  if (!position || position.total < 2) return null;
  return `Question ${position.index + 1} of ${position.total}`;
}
