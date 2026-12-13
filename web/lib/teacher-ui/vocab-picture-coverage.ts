/**
 * Picture coverage helpers for Vocabulary List authoring.
 *
 * Teachers should see at a glance which words already have a picture and
 * which still need one, so these helpers stay pure (no React, no DOM).
 */

export type VocabPictureEntryLike = {
  id?: string;
  word?: string | null;
  imageUrl?: string | null;
};

/**
 * - has_picture: uploaded / hosted picture URL.
 * - local_picture: picture only lives in this browser (data:/blob: URL) and
 *   still needs to be uploaded before students can see it.
 * - missing: no picture yet.
 */
export type VocabPictureStatus = "has_picture" | "local_picture" | "missing";

export function vocabEntryPictureStatus(
  entry: VocabPictureEntryLike,
): VocabPictureStatus {
  const url = entry.imageUrl?.trim();
  if (!url) return "missing";
  if (url.startsWith("data:") || url.startsWith("blob:")) return "local_picture";
  return "has_picture";
}

export function vocabEntryHasPicture(entry: VocabPictureEntryLike): boolean {
  return vocabEntryPictureStatus(entry) !== "missing";
}

export type VocabPictureCoverage = {
  /** Words counted (blank placeholder rows are skipped by default). */
  total: number;
  /** Words with any picture (hosted or local). */
  withPicture: number;
  /** Words with a local-only picture that still needs uploading. */
  localOnly: number;
  /** Words with no picture yet. */
  missing: number;
  /** 0–100, rounded down so "100" only shows when every word is done. */
  percent: number;
  complete: boolean;
  /** Plain-English summary, e.g. "8 of 10 words have pictures". */
  summary: string;
  /** Words still missing a picture, in list order. */
  missingWords: string[];
};

export type VocabPictureCoverageOptions = {
  /** Skip rows whose word is still blank (new, unfinished rows). Default true. */
  ignoreBlankWords?: boolean;
};

export function formatVocabPictureSummary(withPicture: number, total: number): string {
  if (total <= 0) return "Add words to see picture progress";
  if (withPicture >= total) {
    return total === 1 ? "Your word has a picture" : "All " + total + " words have pictures";
  }
  if (total === 1) return "0 of 1 word has a picture";
  const verb = withPicture === 1 ? "has a picture" : "have pictures";
  return withPicture + " of " + total + " words " + verb;
}

export function computeVocabPictureCoverage(
  entries: readonly VocabPictureEntryLike[],
  options: VocabPictureCoverageOptions = {},
): VocabPictureCoverage {
  const ignoreBlankWords = options.ignoreBlankWords ?? true;
  let total = 0;
  let withPicture = 0;
  let localOnly = 0;
  const missingWords: string[] = [];

  for (const entry of entries) {
    const word = entry.word?.trim() ?? "";
    if (ignoreBlankWords && !word) continue;
    total += 1;
    const status = vocabEntryPictureStatus(entry);
    if (status === "missing") {
      missingWords.push(word || "(untitled word)");
      continue;
    }
    withPicture += 1;
    if (status === "local_picture") localOnly += 1;
  }

  const missing = total - withPicture;
  const percent = total > 0 ? Math.floor((withPicture / total) * 100) : 0;
  return {
    total,
    withPicture,
    localOnly,
    missing,
    percent,
    complete: total > 0 && missing === 0,
    summary: formatVocabPictureSummary(withPicture, total),
    missingWords,
  };
}
