import {
  HOBBIES_DAY_1_COMPOSITION,
  type LearningTrackComposition,
} from "@/lib/learning-tracks/composer";

/**
 * Fresh Practice composition for a new track: an empty timeline (no demo beats,
 * no built-in Hobbies vocabulary, no demo images). Teachers add activities from
 * their own vocabulary lists or saved activities.
 */
export function seedPracticeComposition(input: {
  trackId: string;
  title: string;
}): LearningTrackComposition {
  const base = structuredClone(HOBBIES_DAY_1_COMPOSITION);
  const title = input.title.trim() || "Untitled practice track";
  return {
    ...base,
    id: `composition-${input.trackId}`,
    packId: `track-${input.trackId}`,
    packTitle: title,
    title,
    aim: "",
    vocabListId: undefined,
    beats: [],
  };
}

/** Optional sample: Hobbies Day 1 beats, for teachers who want to explore a finished track. */
export function seedSamplePracticeComposition(input: {
  trackId: string;
  title: string;
}): LearningTrackComposition {
  const base = structuredClone(HOBBIES_DAY_1_COMPOSITION);
  const title = input.title.trim() || "Untitled practice track";
  return {
    ...base,
    id: `composition-${input.trackId}`,
    packId: `track-${input.trackId}`,
    packTitle: title,
    title,
    beats: base.beats.map((beat, index) => ({
      ...beat,
      id: `${input.trackId}-beat-${index + 1}`,
    })),
  };
}
