import type {
  LearningTrackBeatInstance,
  LearningTrackBeatKind,
  LearningTrackLibraryFormat,
} from "@/lib/learning-tracks/composition-types";
import { createBeatInstance } from "@/lib/learning-tracks/composition";

/** Activity Bank formats a Practice track beat can play from a saved activity. */
export const LEARNING_TRACK_LIBRARY_FORMATS: readonly LearningTrackLibraryFormat[] = [
  "multiple_choice",
  "letter_mixup",
  "flashcards",
  "listen_and_choose",
  "line_match",
  "true_false",
  "sentence_scramble",
  "fill_blanks",
  "wordsearch",
  "crossword",
  "memory",
  "explore_hotspots",
];

export function isLearningTrackLibraryFormat(
  value: unknown,
): value is LearningTrackLibraryFormat {
  return (
    typeof value === "string" &&
    (LEARNING_TRACK_LIBRARY_FORMATS as readonly string[]).includes(value)
  );
}

export type BankActivityOption = {
  id: string;
  name: string;
  format: LearningTrackLibraryFormat;
  updatedAt: string | null;
};

type BankListPayload = {
  ok?: boolean;
  error?: string;
  activities?: Array<{
    id?: unknown;
    title?: unknown;
    format?: unknown;
    updated_at?: unknown;
  }>;
} | null;

/**
 * Map `GET /api/studio/activities` rows to track picker options.
 * Drops rows a track beat cannot play (vocabulary lists, unknown formats)
 * and, when `format` is given, rows of any other format.
 */
export function bankActivityOptionsFromPayload(
  payload: BankListPayload,
  format?: LearningTrackLibraryFormat,
): BankActivityOption[] {
  const rows = Array.isArray(payload?.activities) ? payload!.activities! : [];
  const options: BankActivityOption[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    if (!row || typeof row.id !== "string" || !row.id.trim()) continue;
    if (!isLearningTrackLibraryFormat(row.format)) continue;
    if (format && row.format !== format) continue;
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    const title = typeof row.title === "string" && row.title.trim() ? row.title.trim() : "Untitled activity";
    options.push({
      id: row.id,
      name: title,
      format: row.format,
      updatedAt: typeof row.updated_at === "string" ? row.updated_at : null,
    });
  }
  return options;
}

/**
 * List the signed-in teacher's saved Activity Bank activities (server, not local IndexedDB),
 * so the ids match what `screensFromLibraryActivity` fetches at compile time.
 */
export async function listBankActivitiesForTrack(
  format?: LearningTrackLibraryFormat,
  fetchImpl: typeof fetch = fetch,
): Promise<BankActivityOption[]> {
  const params = new URLSearchParams({ limit: "100" });
  if (format) params.set("format", format);
  const response = await fetchImpl(`/api/studio/activities?${params.toString()}`, {
    method: "GET",
    credentials: "same-origin",
  });
  const payload = (await response.json().catch(() => null)) as BankListPayload;
  if (!response.ok || !payload?.ok) {
    throw new Error(
      payload?.error ||
        `Could not load your saved activities (${response.status}). Are you signed in as a teacher?`,
    );
  }
  return bankActivityOptionsFromPayload(payload, format);
}

/** Track beat kind that plays a saved activity of this format (formats map 1:1 to kinds). */
export function beatKindForLibraryFormat(
  format: LearningTrackLibraryFormat,
): LearningTrackBeatKind {
  return format;
}

/** New timeline beat that plays a saved Activity Bank activity. */
export function beatFromBankActivity(option: BankActivityOption): LearningTrackBeatInstance {
  const beat = createBeatInstance(beatKindForLibraryFormat(option.format));
  return {
    ...beat,
    label: option.name,
    source: { type: "library", libraryId: option.id, format: option.format },
  };
}

/** Starter beats built from one vocabulary list (learn → check). */
export const VOCAB_STARTER_BEAT_KINDS: readonly LearningTrackBeatKind[] = [
  "flashcards",
  "multiple_choice",
];

export function beatsFromVocabularyList(listId: string): LearningTrackBeatInstance[] {
  return VOCAB_STARTER_BEAT_KINDS.map((kind) => createBeatInstance(kind, undefined, listId));
}
