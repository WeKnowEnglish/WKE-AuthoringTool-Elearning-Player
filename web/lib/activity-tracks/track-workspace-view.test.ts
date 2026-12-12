import { describe, expect, it } from "vitest";
import {
  loadTrackSafely,
  resolveTrackWorkspaceView,
  TRACK_LIST_HREF,
  TRACK_NOT_FOUND_TITLE,
} from "@/lib/activity-tracks/track-workspace-view";

describe("resolveTrackWorkspaceView", () => {
  it("shows not-found (not an endless loading state) for a foreign track", () => {
    expect(resolveTrackWorkspaceView({ loading: false, missing: true, hasDocument: false })).toBe("not-found");
  });
  it("shows loading only while the load is in flight", () => {
    expect(resolveTrackWorkspaceView({ loading: true, missing: false, hasDocument: false })).toBe("loading");
    expect(resolveTrackWorkspaceView({ loading: false, missing: false, hasDocument: true })).toBe("ready");
  });
  it("never stays on loading once the load ended without a document", () => {
    expect(resolveTrackWorkspaceView({ loading: false, missing: false, hasDocument: false })).toBe("not-found");
  });
  it("uses friendly copy and links back to the track list", () => {
    expect(TRACK_NOT_FOUND_TITLE).toBe("Track not found or you don't have access");
    expect(TRACK_LIST_HREF).toBe("/teacher/activity-builder/tracks");
  });
});

describe("loadTrackSafely", () => {
  it("returns the loaded document", async () => {
    await expect(loadTrackSafely(async () => ({ id: "t1" }))).resolves.toEqual({ id: "t1" });
  });
  it("treats access denied (null) and thrown errors as not found", async () => {
    await expect(loadTrackSafely(async () => null)).resolves.toBeNull();
    await expect(
      loadTrackSafely(async () => {
        throw new Error("Not authorized");
      }),
    ).resolves.toBeNull();
  });
  it("gives up after the timeout instead of hanging", async () => {
    await expect(loadTrackSafely(() => new Promise<never>(() => {}), 20)).resolves.toBeNull();
  });
});
