import { describe, expect, it } from "vitest";
import {
  checkServerTrackAccess,
  initialTrackWorkspaceState,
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

// Regression: the foreign-track walkthrough sat on "Loading track…" for 40s+ because the
// not-found decision only happened in a client effect after hydration. The server now
// checks ownership first and the workspace starts in the not-found state.
describe("server-first not-found state", () => {
  it("starts on not-found (never loading) when the server found no saved track", () => {
    const initial = initialTrackWorkspaceState("missing");
    expect(initial).toEqual({ loading: false, missing: true });
    expect(resolveTrackWorkspaceView({ ...initial, hasDocument: false })).toBe("not-found");
  });
  it("still loads on the client when the track exists or the server check failed", () => {
    expect(initialTrackWorkspaceState("found")).toEqual({ loading: true, missing: false });
    expect(initialTrackWorkspaceState("unknown")).toEqual({ loading: true, missing: false });
    expect(initialTrackWorkspaceState(undefined)).toEqual({ loading: true, missing: false });
  });
  it("maps the server lookup to found / missing / unknown without throwing", async () => {
    await expect(checkServerTrackAccess(async () => ({ id: "t1" }))).resolves.toBe("found");
    await expect(checkServerTrackAccess(async () => null)).resolves.toBe("missing");
    await expect(
      checkServerTrackAccess(async () => {
        throw new Error("db down");
      }),
    ).resolves.toBe("unknown");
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
