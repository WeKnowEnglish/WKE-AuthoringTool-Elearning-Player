/** Quiz types most teachers should start with; shown first and highlighted. */
export const RECOMMENDED_QUIZ_FORMATS = ["multiple_choice", "true_false"] as const;

/** One-line, plain-English descriptions of what each quiz type creates. */
export const QUIZ_TYPE_DESCRIPTIONS: Record<string, string> = {
  multiple_choice: "Students pick the right word or picture from 3–4 choices.",
  true_false: "Students decide if a sentence matches the picture.",
  flashcards: "Students flip cards to study each word before testing.",
  letter_mixup: "Students unscramble letters to spell each word.",
  listen_and_choose: "Students hear a word, then tap the matching picture.",
  line_match: "Students draw lines to connect words and pictures.",
  sentence_scramble: "Students put words in order to build a sentence.",
  fill_blanks: "Students type the missing word in each sentence.",
  wordsearch: "Students find the words hidden in a letter grid.",
  crossword: "Students fill a crossword from picture or word clues.",
  memory: "Students flip pairs to match words with pictures.",
};

export function quizTypeDescription(format: string, fallbackHint?: string): string {
  return QUIZ_TYPE_DESCRIPTIONS[format] ?? fallbackHint ?? "";
}

export function groupQuizFormats<T extends { format: string }>(
  formats: readonly T[],
): { recommended: T[]; more: T[] } {
  const recommendedIds = RECOMMENDED_QUIZ_FORMATS as readonly string[];
  const recommended = recommendedIds
    .map((id) => formats.find((row) => row.format === id))
    .filter((row): row is T => Boolean(row));
  const more = formats.filter((row) => !recommendedIds.includes(row.format));
  return { recommended, more };
}

/** Plain-English labels for the Quiz builder's create buttons. */
export function quizCreateButtonLabels(readyCount: number): {
  separate: string;
  separateTitle: string;
  combined: string;
  combinedTitle: string;
} {
  return {
    separate: readyCount <= 1 ? "Create quiz" : `Create ${readyCount} separate quizzes`,
    separateTitle:
      readyCount <= 1
        ? "Create one quiz from your ready card and save it to My Activities"
        : "Create one quiz per card; each is saved to My Activities on its own",
    combined: "Combine into one quiz",
    combinedTitle: "Put every ready card into a single quiz students play start to finish",
  };
}
