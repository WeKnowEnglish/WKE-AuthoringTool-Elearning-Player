import { describe, expect, it } from "vitest";
import {
  computeVocabPictureCoverage,
  formatVocabPictureSummary,
  vocabEntryHasPicture,
  vocabEntryPictureStatus,
} from "@/lib/teacher-ui/vocab-picture-coverage";

describe("vocabEntryPictureStatus", () => {
  it("classifies hosted, local and missing pictures", () => {
    expect(vocabEntryPictureStatus({ imageUrl: "https://cdn.example/cat.webp" })).toBe("has_picture");
    expect(vocabEntryPictureStatus({ imageUrl: "/media/cat.webp" })).toBe("has_picture");
    expect(vocabEntryPictureStatus({ imageUrl: "data:image/png;base64,AAA" })).toBe("local_picture");
    expect(vocabEntryPictureStatus({ imageUrl: "blob:http://x/1" })).toBe("local_picture");
    expect(vocabEntryPictureStatus({ imageUrl: "   " })).toBe("missing");
    expect(vocabEntryPictureStatus({ imageUrl: null })).toBe("missing");
    expect(vocabEntryPictureStatus({})).toBe("missing");
    expect(vocabEntryHasPicture({ imageUrl: "data:image/png;base64,AAA" })).toBe(true);
  });
});

describe("computeVocabPictureCoverage", () => {
  it("counts pictures and lists missing words in order", () => {
    const coverage = computeVocabPictureCoverage([
      { word: "cat", imageUrl: "/cat.webp" },
      { word: "dog" },
      { word: "bird", imageUrl: "data:image/png;base64,AAA" },
      { word: "fish", imageUrl: "" },
    ]);
    expect(coverage).toMatchObject({
      total: 4,
      withPicture: 2,
      localOnly: 1,
      missing: 2,
      percent: 50,
      complete: false,
      summary: "2 of 4 words have pictures",
      missingWords: ["dog", "fish"],
    });
  });

  it("skips blank placeholder rows by default but can include them", () => {
    const entries = [{ word: "cat", imageUrl: "/cat.webp" }, { word: "  " }];
    expect(computeVocabPictureCoverage(entries).total).toBe(1);
    expect(computeVocabPictureCoverage(entries).complete).toBe(true);
    const all = computeVocabPictureCoverage(entries, { ignoreBlankWords: false });
    expect(all.total).toBe(2);
    expect(all.missingWords).toEqual(["(untitled word)"]);
  });

  it("only reports 100% when every word has a picture", () => {
    const entries = Array.from({ length: 200 }, (_, i) => ({
      word: "w" + i,
      imageUrl: i === 0 ? undefined : "/p.webp",
    }));
    expect(computeVocabPictureCoverage(entries).percent).toBe(99);
  });

  it("handles empty lists", () => {
    expect(computeVocabPictureCoverage([])).toMatchObject({
      total: 0,
      percent: 0,
      complete: false,
      summary: "Add words to see picture progress",
    });
  });
});

describe("formatVocabPictureSummary", () => {
  it("uses plain-English, grammatical copy", () => {
    expect(formatVocabPictureSummary(8, 10)).toBe("8 of 10 words have pictures");
    expect(formatVocabPictureSummary(1, 10)).toBe("1 of 10 words has a picture");
    expect(formatVocabPictureSummary(10, 10)).toBe("All 10 words have pictures");
    expect(formatVocabPictureSummary(0, 1)).toBe("0 of 1 word has a picture");
    expect(formatVocabPictureSummary(1, 1)).toBe("Your word has a picture");
  });
});
