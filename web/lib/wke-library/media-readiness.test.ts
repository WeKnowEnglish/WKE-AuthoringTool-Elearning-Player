import { describe, expect, it } from "vitest";
import sources from "@/content/wke-library/starter-vocabulary.json";
import reviews from "@/content/wke-library/audio-reviews.json";
import {
  assertStarterMediaReady,
  auditStarterMedia,
  hasReviewedAudio,
  type AudioReview,
  type AudioReviewManifest,
} from "./media-readiness";

const entry = {
  id: "one",
  word: "red",
  example: "The cherries are red.",
  imageUrl: "https://example.test/red.png",
  definitionEn: "The colour of cherries.",
  audioUrl: "https://example.test/red.wav",
  exampleAudioUrl: "https://example.test/red-sentence.wav",
  definitionAudioUrl: "https://example.test/red-definition.wav",
};
function review(
  field: "word" | "example" | "definition",
  overrides: Partial<AudioReview> = {},
): AudioReview {
  return {
    entryId: entry.id,
    field,
    url:
      field === "word"
        ? entry.audioUrl
        : field === "example"
          ? entry.exampleAudioUrl
          : entry.definitionAudioUrl,
    transcript:
      field === "word"
        ? entry.word
        : field === "example"
          ? entry.example
          : entry.definitionEn,
    origin: "human-recorded",
    sha256: "a".repeat(64),
    reviewedBy: "Test reviewer",
    reviewedAt: "2026-12-04",
    ...overrides,
  };
}
const manifest = (items: AudioReview[]): AudioReviewManifest => ({
  policy: "human-recorded",
  reviews: items,
});
describe("starter media publication readiness", () => {
  it("has 64 words, pictures and definitions, but cannot count unreviewed clips as authentic", () => {
    const rows = auditStarterMedia(sources, reviews as AudioReviewManifest);
    const targets = rows.flatMap((row) => row.entries);
    expect(targets).toHaveLength(64);
    expect(
      targets.every(
        (target) => target.word && target.imageUrl && target.definitionEn,
      ),
    ).toBe(true);
    expect(targets.filter((target) => target.audioUrl)).toHaveLength(33);
    expect(targets.filter((target) => target.exampleAudioUrl)).toHaveLength(7);
    expect(targets.filter((target) => target.definitionAudioUrl)).toHaveLength(8);
    expect(targets.filter((target) => target.wordAudioReviewed)).toHaveLength(
      0,
    );
    expect(() =>
      assertStarterMediaReady(sources, reviews as AudioReviewManifest),
    ).toThrow("Starter publication blocked");
  });
  it("requires matching URL, spoken text, source, reviewer, date and file hash", () => {
    expect(hasReviewedAudio(entry, "word", manifest([review("word")]))).toBe(
      true,
    );
    for (const change of [
      { url: "https://different.test/red.wav" },
      { transcript: "blue" },
      { reviewedBy: "" },
      { reviewedAt: "invalid" },
      { sha256: "" },
      { origin: "generated" as const },
    ]) {
      expect(
        hasReviewedAudio(entry, "word", manifest([review("word", change)])),
      ).toBe(false);
    }
    expect(hasReviewedAudio(entry, "example", manifest([review("word")]))).toBe(
      false,
    );
  });
  it("does not certify generated voice under a human-recorded policy", () => {
    const generated = review("example", { origin: "generated" });
    expect(hasReviewedAudio(entry, "example", manifest([generated]))).toBe(
      false,
    );
    expect(
      hasReviewedAudio(entry, "example", {
        policy: "human-or-generated",
        reviews: [generated],
      }),
    ).toBe(true);
  });
  it("passes only complete reviewed content and still rejects missing definitions", () => {
    const evidence = manifest([
      review("word"),
      review("example"),
      review("definition"),
    ]);
    expect(() =>
      assertStarterMediaReady(
        [{ collection: "test", entries: [entry] }],
        evidence,
      ),
    ).not.toThrow();
    expect(() =>
      assertStarterMediaReady(
        [{ collection: "test", entries: [{ ...entry, definitionEn: "" }] }],
        evidence,
      ),
    ).toThrow();
  });
});
