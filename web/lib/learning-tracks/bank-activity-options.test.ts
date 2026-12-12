import { describe, expect, it, vi } from "vitest";
import {
  bankActivityOptionsFromPayload,
  beatFromBankActivity,
  beatsFromVocabularyList,
  listBankActivitiesForTrack,
} from "@/lib/learning-tracks/bank-activity-options";
import { libraryFormatForBeatKind } from "@/lib/learning-tracks/resolve-beat-screens";

const payload = {
  ok: true,
  activities: [
    { id: "mcq-1", title: "Unit 3 rooms quiz", format: "multiple_choice", updated_at: "2026-12-12T10:00:00Z" },
    { id: "vocab-1", title: "Unit 3 words", format: "vocabulary_list", updated_at: "x" },
    { id: "tf-1", title: " ", format: "true_false" },
    { id: "mcq-1", title: "duplicate", format: "multiple_choice" },
    { title: "no id", format: "multiple_choice" },
  ],
};

describe("bankActivityOptionsFromPayload", () => {
  it("lists playable saved activities from the server Activity Bank", () => {
    expect(bankActivityOptionsFromPayload(payload)).toEqual([
      { id: "mcq-1", name: "Unit 3 rooms quiz", format: "multiple_choice", updatedAt: "2026-12-12T10:00:00Z" },
      { id: "tf-1", name: "Untitled activity", format: "true_false", updatedAt: null },
    ]);
  });

  it("filters by beat format", () => {
    expect(bankActivityOptionsFromPayload(payload, "true_false").map((row) => row.id)).toEqual(["tf-1"]);
    expect(bankActivityOptionsFromPayload(null)).toEqual([]);
  });
});

describe("listBankActivitiesForTrack", () => {
  it("queries the teacher Activity Bank (not local IndexedDB) by format", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify(payload), { status: 200 }),
    ) as unknown as typeof fetch;
    const rows = await listBankActivitiesForTrack("multiple_choice", fetchImpl);
    expect(rows.map((row) => row.id)).toEqual(["mcq-1"]);
    const url = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][0];
    expect(url).toBe("/api/studio/activities?limit=100&format=multiple_choice");
  });

  it("surfaces a clear error when the bank cannot be read", async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ error: "Teacher sign-in required." }), { status: 401 })) as unknown as typeof fetch;
    await expect(listBankActivitiesForTrack(undefined, fetchImpl)).rejects.toThrow(
      "Teacher sign-in required.",
    );
  });
});

describe("beatFromBankActivity", () => {
  it("creates a library-sourced beat whose kind matches the saved format", () => {
    const beat = beatFromBankActivity({
      id: "mcq-1",
      name: "Unit 3 rooms quiz",
      format: "multiple_choice",
      updatedAt: null,
    });
    expect(beat.kind).toBe("multiple_choice");
    expect(libraryFormatForBeatKind(beat.kind)).toBe("multiple_choice");
    expect(beat.label).toBe("Unit 3 rooms quiz");
    expect(beat.source).toEqual({ type: "library", libraryId: "mcq-1", format: "multiple_choice" });
  });
});

describe("beatsFromVocabularyList", () => {
  it("adds flashcards and a multiple choice quiz compiled from the teacher's list", () => {
    const beats = beatsFromVocabularyList("list-123");
    expect(beats.map((beat) => beat.kind)).toEqual(["flashcards", "multiple_choice"]);
    for (const beat of beats) {
      expect(beat.source.type).toBe("vocab_compile");
      if (beat.source.type === "vocab_compile") expect(beat.source.listId).toBe("list-123");
    }
    expect(new Set(beats.map((beat) => beat.id)).size).toBe(2);
  });
});
