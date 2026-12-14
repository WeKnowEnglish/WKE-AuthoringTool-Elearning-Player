import { describe, expect, it } from "vitest";
import { canReadPackPreview, inboxPackEndpoints } from "@/lib/dev/pack-preview-source";
import { getStudioPackInbox, putStudioPackInbox } from "@/lib/dev/studio-pack-inbox";

describe("inboxPackEndpoints", () => {
  it("uses only the teacher preview route in production (dev inbox returns 403 there)", () => {
    expect(inboxPackEndpoints("abc", true)).toEqual(["/api/teacher/pack-preview/abc"]);
  });
  it("falls back to the dev Studio inbox outside production", () => {
    expect(inboxPackEndpoints("a b", false)).toEqual([
      "/api/teacher/pack-preview/a%20b",
      "/api/dev/studio-pack-inbox/a%20b",
    ]);
  });
});

describe("teacher pack preview ownership", () => {
  it("stores the creating teacher and only lets that teacher read it back", () => {
    const entry = putStudioPackInbox({
      format: "learning_track",
      pack: { id: "track-1" },
      filename: "unit-3.learning-track.lessonplayer.json",
      ownerId: "teacher-a",
    });
    const stored = getStudioPackInbox(entry.id);
    expect(stored?.ownerId).toBe("teacher-a");
    expect(canReadPackPreview(stored, "teacher-a")).toBe(true);
    expect(canReadPackPreview(stored, "teacher-b")).toBe(false);
  });
  it("refuses ownerless dev inbox entries and missing entries", () => {
    const entry = putStudioPackInbox({ format: "learning_track", pack: {} });
    expect(canReadPackPreview(getStudioPackInbox(entry.id), "teacher-a")).toBe(false);
    expect(canReadPackPreview(null, "teacher-a")).toBe(false);
  });
});
