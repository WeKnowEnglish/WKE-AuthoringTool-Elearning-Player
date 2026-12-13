import { describe, expect, it } from "vitest";
import sources from "@/content/wke-library/starter-vocabulary.json";
import { buildCollectionSeeds } from "./collection-seeds";
import {
  WKE_COLLECTIONS,
  filterLibraryItems,
  parseCatalogMetadata,
  orderLibraryOverview,
} from "./collections";
import { freezeStudioHomeworkSource } from "@/lib/class-homework/freeze-studio-source";
import { spacePackToLessonScreens } from "@/lib/teacher-space/pack-to-screens";
import { mapWkeLibrarySummary } from "./map-row";

describe("curated collection content", () => {
  const seeds = buildCollectionSeeds();
  it("provides eight distinct collections with four purposeful, complete activities each", () => {
    expect(WKE_COLLECTIONS).toHaveLength(8);
    expect(seeds).toHaveLength(32);
    expect(new Set(seeds.map((item) => item.slug)).size).toBe(32);
    for (const collection of WKE_COLLECTIONS) {
      expect(
        seeds
          .filter((item) => item.source.catalog.collectionId === collection.id)
          .map((item) => item.source.catalog.stage),
      ).toEqual(["learn", "recognize", "listen", "apply"]);
    }
  });
  it.each(seeds)(
    "freezes and previews $slug through the existing learning pipeline",
    (item) => {
      const frozen = freezeStudioHomeworkSource({
        activityId: item.slug,
        format: item.format,
        pack: item.pack,
        authoring: item.authoring,
      });
      expect(frozen.type).toBe("studio_activity");
      expect(
        spacePackToLessonScreens(item.format, item.pack, item.slug).screens
          .length,
      ).toBeGreaterThan(0);
      expect(item.source.catalog.itemCount).toBe(8);
    },
  );
  it("contains pictures, meaningful examples and provenance without placeholders or local media", () => {
    for (const source of sources) {
      expect(source.sourceActivityId).toMatch(/^[a-f0-9-]{36}$/);
      expect(source.creditName).toBeTruthy();
      for (const entry of source.entries) {
        expect(entry.imageUrl).toMatch(/^https:\/\//);
        expect(entry.definitionEn).toBeTruthy();
        expect(entry.word).not.toMatch(/new word|untitled|gorrila|pumkins/i);
        expect(entry.example.toLowerCase()).toContain(entry.word.toLowerCase());
      }
    }
  });
  it("actually includes definitions on every learning card, not just in the source file", () => {
    for (const item of seeds.filter((seed) => seed.format === "flashcards")) {
      const pack = item.pack as {
        screens: {
          cards: { faces: { definition?: string }; back_faces: string[] }[];
        }[];
      };
      for (const card of pack.screens.flatMap((screen) => screen.cards)) {
        expect(card.faces.definition).toBeTruthy();
        expect(card.back_faces).toContain("definition");
      }
    }
  });
  it("keeps legacy word recordings out of the revised sentence-listening tasks", () => {
    for (const item of seeds.filter(
      (seed) => seed.format === "listen_and_choose",
    )) {
      const pack = item.pack as { screens: Record<string, unknown>[] };
      expect(JSON.stringify(pack)).not.toContain("prompt_audio_url");
      expect(item.source.catalog.audio).toBe("device-voice");
    }
  });
});

describe("catalog metadata and discovery", () => {
  it("rejects malformed metadata instead of advertising incorrect readiness", () => {
    expect(
      parseCatalogMetadata({
        catalog: { collectionId: "unknown", minutes: 3 },
      }),
    ).toBeNull();
    expect(
      parseCatalogMetadata({
        catalog: { ...buildCollectionSeeds()[0].source.catalog, minutes: -1 },
      }),
    ).toBeNull();
  });
  it("filters by collection, level range, format and language target together", () => {
    const rows = buildCollectionSeeds().map((item, index) =>
      mapWkeLibrarySummary({
        ...item,
        id: String(index),
        status: "published",
        updated_at: "2026-12-04",
      }),
    );
    expect(
      filterLibraryItems(rows, {
        collection: "home",
        level: "A2",
        format: "multiple_choice",
        query: "pillow",
      }),
    ).toHaveLength(1);
    expect(filterLibraryItems(rows, { level: "B1" })).toHaveLength(4);
    expect(
      filterLibraryItems(rows, { query: "no matching material" }),
    ).toHaveLength(0);
    expect(filterLibraryItems(rows, { query: "painting" })).toHaveLength(4);
    expect(
      new Set(
        orderLibraryOverview(rows)
          .slice(0, 8)
          .map((row) => row.catalog?.collectionId),
      ).size,
    ).toBe(8);
  });
});
