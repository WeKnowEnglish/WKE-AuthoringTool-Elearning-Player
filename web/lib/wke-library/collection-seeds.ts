import sources from "@/content/wke-library/starter-vocabulary.json";
import audioReviews from "@/content/wke-library/audio-reviews.json";
import { hasReviewedAudio, type AudioReviewManifest } from "./media-readiness";
import { compileQuizzesFromVocabList } from "@/lib/activity-builder/games/compile-from-vocab-list";
import { exportCoreModuleToLessonPlayer } from "@/lib/activity-builder/core-modules/registry";
import { validateVocabularyListDocument } from "@/lib/activity-builder/vocabulary-list/document";
import { validateStudioActivityPack } from "@/lib/studio-activities/validate";
import { WKE_COLLECTIONS, type WkeCatalogMetadata } from "./collections";

export const COLLECTION_PRACTICE_MODES = [
  {
    format: "flashcards",
    stage: "learn",
    label: "Learn the words",
    minutes: 4,
    objective: "Match the pictures to the target words and phrases.",
    successCriteria:
      "Name each picture before turning the card; revisit the ones you need help with.",
  },
  {
    format: "multiple_choice",
    stage: "recognize",
    label: "Picture quick check",
    minutes: 4,
    objective: "Choose the correct word or phrase for each picture.",
    successCriteria:
      "Aim for at least 6 of 8 correct on your first try; review any missed words.",
  },
  {
    format: "listen_and_choose",
    stage: "listen",
    label: "Listen & choose",
    minutes: 5,
    objective: "Listen to a short sentence and select the matching picture.",
    successCriteria:
      "Aim for at least 6 of 8 correct; replay when needed. Device voice provides the sentences.",
  },
  {
    format: "fill_blanks",
    stage: "apply",
    label: "Use it in a sentence",
    minutes: 5,
    objective: "Complete a short sentence with the target word or phrase.",
    successCriteria:
      "Complete at least 6 of 8 sentences, then read the corrected sentences aloud.",
  },
] as const;

/** Curated source copies; publication separately requires completed media review. */
export function buildCollectionSeeds() {
  return WKE_COLLECTIONS.flatMap((collection, collectionIndex) => {
    const source = sources.find((item) => item.collection === collection.id);
    if (!source) throw new Error(`Missing source for ${collection.id}`);
    const list = validateVocabularyListDocument({
      version: 1,
      kind: "vocabulary-list",
      id: `wke-${collection.id}-v1`,
      name: collection.title,
      cefr: collection.cefr,
      entries: source.entries,
    });
    return COLLECTION_PRACTICE_MODES.map((mode, modeIndex) => {
      const reviewManifest = audioReviews as AudioReviewManifest;
      const hasSentenceRecordings = list.entries.every((entry) =>
        hasReviewedAudio(entry, "example", reviewManifest),
      );
      // A word recording must never replace a sentence recording. Until the full
      // sentence set is reviewed, the draft preview consistently uses device voice.
      const compileList =
        mode.format === "listen_and_choose"
          ? {
              ...list,
              entries: list.entries.map((entry) => ({
                ...entry,
                audioUrl: undefined,
                exampleAudioUrl: hasSentenceRecordings
                  ? entry.exampleAudioUrl
                  : undefined,
              })),
            }
          : list;
      const compiled = compileQuizzesFromVocabList({
        list: compileList,
        formats: [mode.format],
        mcStableItems: true,
        mcMasterQuestion: "Which word or phrase matches the picture?",
        flashcardsFrontFaces: ["picture"],
        flashcardsBackFaces: ["word", "definition", "example"],
      });
      const result = compiled.results[0];
      if (!result || compiled.skipped.length || result.itemCount !== 8)
        throw new Error(`Incomplete ${collection.id}/${mode.format}`);
      const pack = exportCoreModuleToLessonPlayer(mode.format, result.document);
      const validated = validateStudioActivityPack(
        mode.format,
        pack,
        result.document,
      );
      const catalog: WkeCatalogMetadata = {
        collectionId: collection.id,
        objective: mode.objective,
        successCriteria:
          hasSentenceRecordings && mode.stage === "listen"
            ? "Aim for at least 6 of 8 correct; replay the reviewed recordings when needed."
            : mode.successCriteria,
        minutes: mode.minutes,
        itemCount: 8,
        stage: mode.stage,
        version: 1,
        ...(mode.stage === "listen"
          ? {
              audio: hasSentenceRecordings
                ? list.entries.every((entry) =>
                    hasReviewedAudio(entry, "example", {
                      ...reviewManifest,
                      policy: "human-recorded",
                    }),
                  )
                  ? ("human-recording" as const)
                  : ("generated-recording" as const)
                : ("device-voice" as const),
            }
          : {}),
      };
      return {
        slug: `collection-${collection.id}-${mode.stage}-v1`,
        format: mode.format,
        title: `${collection.shortTitle} · ${mode.label}`,
        description: mode.objective,
        cefr: collection.cefr,
        tags: [
          ...new Set([
            collection.shortTitle,
            collection.audience,
            mode.stage,
            ...list.entries.map((entry) => entry.word),
          ]),
        ],
        sort_order: 100 + collectionIndex * 10 + modeIndex,
        cover_image_url: list.entries[modeIndex * 2].imageUrl ?? null,
        credit_name: source.creditName,
        pack: validated.pack,
        authoring: validated.authoring,
        source: {
          via: "curated_collection",
          sourceActivityId: source.sourceActivityId,
          sourceTitle: source.sourceTitle,
          catalog,
        },
      };
    });
  });
}
