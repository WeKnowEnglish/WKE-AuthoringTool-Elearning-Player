import { describe, expect, it } from "vitest";
import { hasRemotePackQuery, resolvePilotPackGate } from "@/lib/pilots/pilot-pack-gate";

describe("resolvePilotPackGate", () => {
  it("shows the sample and dev controls on the bare pilot URL", () => {
    expect(
      resolvePilotPackGate({
        remoteRequested: false,
        remoteLoading: false,
        remoteApplied: false,
        remoteError: null,
      }),
    ).toEqual({ view: "player", showSampleControls: true });
  });

  it("never mounts the bakery sample while a real activity is loading", () => {
    expect(
      resolvePilotPackGate({
        remoteRequested: true,
        remoteLoading: true,
        remoteApplied: false,
        remoteError: null,
      }),
    ).toEqual({ view: "loading", showSampleControls: false });
  });

  it("keeps showing loading between fetch completion and the pack being applied", () => {
    expect(
      resolvePilotPackGate({
        remoteRequested: true,
        remoteLoading: false,
        remoteApplied: false,
        remoteError: null,
      }).view,
    ).toBe("loading");
  });

  it("plays the teacher pack without dev controls once applied", () => {
    expect(
      resolvePilotPackGate({
        remoteRequested: true,
        remoteLoading: false,
        remoteApplied: true,
        remoteError: null,
      }),
    ).toEqual({ view: "player", showSampleControls: false });
  });

  it("shows an error instead of falling back to the sample", () => {
    expect(
      resolvePilotPackGate({
        remoteRequested: true,
        remoteLoading: false,
        remoteApplied: false,
        remoteError: "Could not load Activity Bank pack.",
      }),
    ).toEqual({ view: "error", showSampleControls: false });
  });
});

describe("hasRemotePackQuery", () => {
  it("detects ?activity= and ?inbox=", () => {
    expect(hasRemotePackQuery(new URLSearchParams("activity=abc"))).toBe(true);
    expect(hasRemotePackQuery(new URLSearchParams("inbox=xyz"))).toBe(true);
    expect(hasRemotePackQuery(new URLSearchParams("activity=%20"))).toBe(false);
    expect(hasRemotePackQuery(new URLSearchParams(""))).toBe(false);
    expect(hasRemotePackQuery(null)).toBe(false);
  });
});
