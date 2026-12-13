export type AudioReview = {
  entryId: string;
  field: "word" | "example" | "definition";
  url: string;
  transcript: string;
  origin: "human-recorded" | "generated";
  sha256: string;
  reviewedBy: string;
  reviewedAt: string;
};
export type AudioReviewManifest = {
  policy: "human-recorded" | "human-or-generated";
  reviews: readonly AudioReview[];
};
type Entry = {
  id: string;
  word: string;
  imageUrl?: string;
  definitionEn?: string;
  example?: string;
  audioUrl?: string;
  exampleAudioUrl?: string;
  definitionAudioUrl?: string;
};
type Source = { collection: string; entries: readonly Entry[] };
const normalize = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[.!?,;:]+$/g, "")
    .replace(/\s+/g, " ");

/** A URL or a filename is not evidence of authentic, matching speech. */
export function hasReviewedAudio(
  entry: Entry,
  field: "word" | "example" | "definition",
  manifest: AudioReviewManifest,
) {
  const url =
    field === "word"
      ? entry.audioUrl
      : field === "example"
        ? entry.exampleAudioUrl
        : entry.definitionAudioUrl;
  const expected =
    field === "word"
      ? entry.word
      : field === "example"
        ? entry.example
        : entry.definitionEn;
  if (!url || !/^https:\/\//.test(url) || !expected?.trim()) return false;
  return manifest.reviews.some(
    (review) =>
      review.entryId === entry.id &&
      review.field === field &&
      review.url === url &&
      normalize(review.transcript) === normalize(expected) &&
      Boolean(review.reviewedBy.trim()) &&
      Number.isFinite(Date.parse(review.reviewedAt)) &&
      /^[a-f0-9]{64}$/i.test(review.sha256) &&
      (review.origin === "human-recorded" ||
        (manifest.policy === "human-or-generated" &&
          review.origin === "generated")),
  );
}

export function auditStarterMedia(
  sources: readonly Source[],
  manifest: AudioReviewManifest,
) {
  return sources.map((source) => {
    const entries = source.entries.map((entry) => {
      const issues: string[] = [];
      if (!entry.word.trim()) issues.push("missing_word");
      if (!entry.imageUrl || !/^https:\/\//.test(entry.imageUrl))
        issues.push("missing_picture");
      if (!entry.definitionEn?.trim()) issues.push("missing_definition");
      if (!entry.example?.trim()) issues.push("missing_example");
      if (!entry.audioUrl) issues.push("missing_word_audio");
      else if (!hasReviewedAudio(entry, "word", manifest))
        issues.push("word_audio_needs_review");
      if (!entry.exampleAudioUrl) issues.push("missing_sentence_audio");
      else if (!hasReviewedAudio(entry, "example", manifest))
        issues.push("sentence_audio_needs_review");
      if (!entry.definitionAudioUrl) issues.push("missing_definition_audio");
      else if (!hasReviewedAudio(entry, "definition", manifest))
        issues.push("definition_audio_needs_review");
      return {
        ...entry,
        wordAudioReviewed: hasReviewedAudio(entry, "word", manifest),
        sentenceAudioReviewed: hasReviewedAudio(entry, "example", manifest),
        definitionAudioReviewed: hasReviewedAudio(
          entry,
          "definition",
          manifest,
        ),
        ready: issues.length === 0,
        issues,
      };
    });
    return {
      collection: source.collection,
      ready: entries.every((entry) => entry.ready),
      entries,
    };
  });
}

/** Fail before publishing the starter batch; parsers alone do not establish media readiness. */
export function assertStarterMediaReady(
  sources: readonly Source[],
  manifest: AudioReviewManifest,
) {
  if (!sources.length || sources.some((source) => !source.entries.length))
    throw new Error("Starter publication blocked: no targets to audit.");
  const rows = auditStarterMedia(sources, manifest).flatMap(
    (source) => source.entries,
  );
  const failing = rows.filter((entry) => !entry.ready);
  if (failing.length) {
    const missingWords = rows.filter((entry) => !entry.audioUrl).length;
    const missingSentences = rows.filter(
      (entry) => !entry.exampleAudioUrl,
    ).length;
    const unreviewed = rows.filter(
      (entry) => entry.audioUrl && !entry.wordAudioReviewed,
    ).length;
    const missingDefinitions = rows.filter(
      (entry) => !entry.definitionAudioUrl,
    ).length;
    throw new Error(
      `Starter publication blocked: ${failing.length} targets need media QA (${missingWords} missing word recordings, ${missingSentences} missing sentence recordings, ${missingDefinitions} missing definition recordings, ${unreviewed} existing word clips need review). Complete the library media audit before publishing.`,
    );
  }
}
