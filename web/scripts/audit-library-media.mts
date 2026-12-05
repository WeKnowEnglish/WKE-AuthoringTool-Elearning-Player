import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sources from "../content/wke-library/starter-vocabulary.json";
import reviewData from "../content/wke-library/audio-reviews.json";
import {
  auditStarterMedia,
  type AudioReviewManifest,
} from "../lib/wke-library/media-readiness";
import { buildCollectionSeeds } from "../lib/wke-library/collection-seeds";

const root = fileURLToPath(new URL("../../", import.meta.url));
const out = path.join(root, ".codex-build/library-media-audit");
mkdirSync(out, { recursive: true });
const assetFile = path.join(out, "asset-checks.json");
type Asset = {
  url: string;
  kind: string;
  status?: number;
  decoded?: boolean;
  error?: string;
  sha256?: string;
  durationSeconds?: number;
  peak?: number;
  rms?: number;
};
const assets: Asset[] = existsSync(assetFile)
  ? JSON.parse(readFileSync(assetFile, "utf8"))
  : [];
const byUrl = new Map(assets.map((asset) => [asset.url, asset]));
const collections = auditStarterMedia(
  sources,
  reviewData as AudioReviewManifest,
);
const entries = collections.flatMap((collection) => collection.entries);
const collectionRows = collections.map((collection) => ({
  collection: collection.collection,
  targets: collection.entries.length,
  words: collection.entries.filter((entry) => entry.word.trim()).length,
  pictures: collection.entries.filter((entry) => entry.imageUrl).length,
  definitions: collection.entries.filter((entry) => entry.definitionEn?.trim())
    .length,
  wordClips: collection.entries.filter((entry) => entry.audioUrl).length,
  verifiedWordClips: collection.entries.filter(
    (entry) => entry.wordAudioReviewed,
  ).length,
  sentenceClips: collection.entries.filter((entry) => entry.exampleAudioUrl)
    .length,
  verifiedSentenceClips: collection.entries.filter(
    (entry) => entry.sentenceAudioReviewed,
  ).length,
  definitionClips: collection.entries.filter(
    (entry) => entry.definitionAudioUrl,
  ).length,
  ready: collection.ready,
}));
const activities = buildCollectionSeeds().map((item) => ({
  slug: item.slug,
  title: item.title,
  format: item.format,
  collection: item.source.catalog.collectionId,
  ...collectionRows.find(
    (collection) => collection.collection === item.source.catalog.collectionId,
  ),
  definitionsShown: item.format === "flashcards",
  audioMode: item.source.catalog.audio ?? "word_clips_where_available",
}));
const recordingTasks = collections.flatMap((collection) =>
  collection.entries.flatMap((entry) =>
    [
      {
        entryId: entry.id,
        collection: collection.collection,
        field: "word",
        text: entry.word,
        currentUrl: entry.audioUrl ?? null,
        reviewed: entry.wordAudioReviewed,
      },
      {
        entryId: entry.id,
        collection: collection.collection,
        field: "example",
        text: entry.example ?? "",
        currentUrl: entry.exampleAudioUrl ?? null,
        reviewed: entry.sentenceAudioReviewed,
      },
      {
        entryId: entry.id,
        collection: collection.collection,
        field: "definition",
        text: entry.definitionEn ?? "",
        currentUrl: entry.definitionAudioUrl ?? null,
        reviewed: entry.definitionAudioReviewed,
      },
    ].filter((task) => !task.reviewed),
  ),
);
const hashMismatches = (reviewData as AudioReviewManifest).reviews.filter(
  (review) => {
    const actual = byUrl.get(review.url);
    return actual?.sha256 && actual.sha256 !== review.sha256;
  },
);
const neededUrls = new Set(
  entries.flatMap((entry) =>
    [
      entry.imageUrl,
      entry.audioUrl,
      entry.exampleAudioUrl,
      entry.definitionAudioUrl,
    ].filter((url): url is string => Boolean(url)),
  ),
);
const uncheckedUrls = [...neededUrls].filter((url) => !byUrl.has(url));
const technicalProblems = assets.filter(
  (asset) =>
    neededUrls.has(asset.url) &&
    (asset.error || asset.status !== 200 || !asset.decoded),
);
const peakWarnings = entries
  .filter(
    (entry) => entry.audioUrl && (byUrl.get(entry.audioUrl)?.peak ?? 0) >= 1,
  )
  .map((entry) => ({
    word: entry.word,
    url: entry.audioUrl,
    peak: byUrl.get(entry.audioUrl!)?.peak,
    note: "Decoded peak exceeds full scale; listen for distortion. Compressed-audio overshoot alone is not proof of clipping.",
  }));
const report = {
  auditedAt: new Date().toISOString(),
  policy: reviewData.policy,
  scope:
    "32 prepared activities from 64 shared language targets; original private materials unchanged",
  summary: {
    collections: collections.length,
    activities: activities.length,
    targets: entries.length,
    definitions: entries.filter((entry) => entry.definitionEn?.trim()).length,
    wordClips: entries.filter((entry) => entry.audioUrl).length,
    missingWordClips: entries.filter((entry) => !entry.audioUrl).length,
    sentenceClips: entries.filter((entry) => entry.exampleAudioUrl).length,
    missingSentenceClips: entries.filter((entry) => !entry.exampleAudioUrl)
      .length,
    reviewedWordClips: entries.filter((entry) => entry.wordAudioReviewed)
      .length,
    reviewedSentenceClips: entries.filter(
      (entry) => entry.sentenceAudioReviewed,
    ).length,
    definitionClips: entries.filter((entry) => entry.definitionAudioUrl).length,
    missingDefinitionClips: entries.filter((entry) => !entry.definitionAudioUrl)
      .length,
    publicationReady:
      collections.every((collection) => collection.ready) &&
      !uncheckedUrls.length &&
      !technicalProblems.length &&
      !hashMismatches.length,
    networkAssetsChecked: assets.length,
    uncheckedReferencedAssets: uncheckedUrls.length,
    technicalProblems: technicalProblems.length,
    reviewHashMismatches: hashMismatches.length,
  },
  collections: collectionRows,
  activities,
  entries,
  recordingTasks,
  technicalProblems,
  peakWarnings,
  interpretation:
    "Technical decoding and filename hints do not verify words spoken, human origin, accent, pronunciation or naturalness. Only matching, attributed review evidence counts as reviewed audio. Definitions are shown on learning cards; answer checks intentionally do not reveal them.",
};
writeFileSync(
  path.join(out, "audit.json"),
  JSON.stringify(report, null, 2) + "\n",
);
writeFileSync(
  path.join(out, "recording-tasks.json"),
  JSON.stringify(recordingTasks, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    { summary: report.summary, collections: collectionRows, output: out },
    null,
    2,
  ),
);
if (
  process.argv.includes("--require-ready") &&
  !report.summary.publicationReady
)
  process.exitCode = 1;
