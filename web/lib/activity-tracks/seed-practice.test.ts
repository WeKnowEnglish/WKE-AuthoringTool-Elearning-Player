import { describe, expect, it } from "vitest";
import {
  seedPracticeComposition,
  seedSamplePracticeComposition,
} from "@/lib/activity-tracks/seed-practice";
import { createEmptyActivityTrack } from "@/lib/activity-tracks/types";

describe("seedPracticeComposition", () => {
  it("starts a new Practice track with an empty timeline and no demo content", () => {
    const composition = seedPracticeComposition({ trackId: "t1", title: "Unit 3 practice" });
    expect(composition.beats).toEqual([]);
    expect(composition.vocabListId).toBeUndefined();
    expect(composition.title).toBe("Unit 3 practice");
    const json = JSON.stringify(composition);
    expect(json).not.toContain("hobbies-and-likes-classroom.png");
  });

  it("is what a new Practice track document gets", () => {
    const doc = createEmptyActivityTrack({ mode: "practice", title: "My track" });
    expect(doc.practiceComposition?.beats).toEqual([]);
  });

  it("keeps the Hobbies sample available as an explicit option", () => {
    const sample = seedSamplePracticeComposition({ trackId: "t1", title: "Sample" });
    expect(sample.beats.length).toBeGreaterThan(0);
    expect(sample.beats.every((beat) => beat.id.startsWith("t1-beat-"))).toBe(true);
  });
});
