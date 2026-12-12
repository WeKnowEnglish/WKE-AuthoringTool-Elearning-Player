import type { CoreModuleId } from "@/lib/activity-builder/core-modules/types";

/**
 * Visual metadata for the "Compile activities from a word list" picker.
 * Keyed by every core module so new formats fail typecheck until described.
 */

export type CompileFormatIconKey =
  | "multiple_choice"
  | "scramble"
  | "cards"
  | "listen"
  | "match"
  | "true_false"
  | "sentence"
  | "write"
  | "search"
  | "memory";

export type CompileFormatCardMeta = {
  title: string;
  /** One plain-English line: what students do. */
  description: string;
  icon: CompileFormatIconKey;
};

export const COMPILE_FORMAT_CARD_META: Record<CoreModuleId, CompileFormatCardMeta> = {
  multiple_choice: {
    title: "Multiple choice",
    description: "Students see a picture or clue and pick the right word.",
    icon: "multiple_choice",
  },
  letter_mixup: {
    title: "Letter scramble",
    description: "Students put mixed-up letters in order to spell each word.",
    icon: "scramble",
  },
  flashcards: {
    title: "Flashcards",
    description: "Students flip picture cards to see, hear and say each word.",
    icon: "cards",
  },
  listen_and_choose: {
    title: "Listen and choose",
    description: "Students hear a word and tap the matching picture.",
    icon: "listen",
  },
  line_match: {
    title: "Matching",
    description: "Students draw lines to match each word with its picture.",
    icon: "match",
  },
  true_false: {
    title: "True / False",
    description: "Students decide if a word matches its picture or meaning.",
    icon: "true_false",
  },
  sentence_scramble: {
    title: "Sentence scramble",
    description: "Students put words in order to rebuild the example sentence.",
    icon: "sentence",
  },
  fill_blanks: {
    title: "Fill in the blanks",
    description: "Students type the missing word in each example sentence.",
    icon: "write",
  },
  wordsearch: {
    title: "Word search",
    description: "Students find the hidden words in a grid of letters.",
    icon: "search",
  },
  crossword: {
    title: "Crossword",
    description: "Students use picture and meaning clues to fill the grid.",
    icon: "write",
  },
  memory: {
    title: "Memory",
    description: "Students flip cards to find matching word and picture pairs.",
    icon: "memory",
  },
};

export type CompileFormatOption<F extends string = CoreModuleId> = {
  format: F;
  label: string;
};

export type CompileFormatCard<F extends string = CoreModuleId> = CompileFormatCardMeta & {
  format: F;
  selected: boolean;
};

export function compileFormatCardMeta(format: string, fallbackLabel?: string): CompileFormatCardMeta {
  const meta = (COMPILE_FORMAT_CARD_META as Record<string, CompileFormatCardMeta | undefined>)[format];
  if (meta) return meta;
  return {
    title: fallbackLabel?.trim() || format.replace(/_/g, " "),
    description: "Students practise the words in this list.",
    icon: "multiple_choice",
  };
}

export function buildCompileFormatCards<F extends string>(
  options: readonly CompileFormatOption<F>[],
  selected: readonly F[],
): CompileFormatCard<F>[] {
  const picked = new Set<string>(selected);
  return options.map((option) => ({
    ...compileFormatCardMeta(option.format, option.label),
    format: option.format,
    selected: picked.has(option.format),
  }));
}

/** Toggle a format while keeping the picker's display order stable. */
export function toggleCompileFormatSelection<F extends string>(
  selected: readonly F[],
  format: F,
  order?: readonly F[],
): F[] {
  const next = selected.includes(format)
    ? selected.filter((item) => item !== format)
    : [...selected, format];
  if (!order) return next;
  const rank = new Map(order.map((item, index) => [item, index] as const));
  return [...next].sort(
    (a, b) => (rank.get(a) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b) ?? Number.MAX_SAFE_INTEGER),
  );
}

function activitiesNoun(count: number): string {
  return count === 1 ? "activity" : "activities";
}

/** Primary CTA copy, e.g. "Create 3 activities". */
export function compileCtaLabel(count: number, busy = false): string {
  if (busy) return "Creating " + count + " " + activitiesNoun(count) + "…";
  if (count < 1) return "Choose at least one activity";
  return "Create " + count + " " + activitiesNoun(count);
}

/** Toast copy after a compile, e.g. "3 activities created". */
export function compileResultToast(createdCount: number, skippedWords = 0): string {
  const base =
    createdCount < 1
      ? "No activities were created"
      : createdCount + " " + activitiesNoun(createdCount) + " created";
  if (skippedWords < 1) return base;
  return base + " · " + skippedWords + " word" + (skippedWords === 1 ? "" : "s") + " skipped";
}
