import { describe, expect, it } from "vitest";
import {
  hasRemotePackQuery,
  resolvePilotPackGate,
  resolvePilotPackHeader,
} from "@/lib/pilots/pilot-pack-gate";

// Regression: a failed ?activity= load showed "Bakery quick check" / "Loading your quiz…"
// above the red error box because the header read the built-in sample pack's name.
describe("resolvePilotPackHeader", () => {
  const remote = { remoteRequested: true, remoteApplied: false };
  const base = {
    pilotTitle: "Quizzes · Multiple choice (pilot)",
    packTitle: "Bakery quick check",
    playerSubtitle: "Multiple choice · 5 questions",
  };

  it("never shows the bakery sample title or a loading subtitle on error", () => {
    const gate = resolvePilotPackGate({ ...remote, remoteLoading: false, remoteError: "Not found (404)" });
    expect(gate.view).toBe("error");
    const quiz = resolvePilotPackHeader({ gate, kind: "quiz", ...base });
    expect(quiz.title).toBe("Quiz unavailable");
    expect(quiz.title).not.toMatch(/bakery/i);
    expect(quiz.subtitle).not.toMatch(/loading/i);
    const tf = resolvePilotPackHeader({
      gate,
      kind: "activity",
      ...base,
      packTitle: "Bakery true/false",
      playerSubtitle: "True or false",
    });
    expect(tf.title).toBe("Activity unavailable");
    expect(tf.subtitle).not.toMatch(/loading/i);
  });

  it("shows a neutral loading title (not the sample name) while loading", () => {
    const gate = resolvePilotPackGate({ ...remote, remoteLoading: true, remoteError: null });
    expect(resolvePilotPackHeader({ gate, kind: "quiz", ...base }).title).toBe("Loading quiz…");
    expect(resolvePilotPackHeader({ gate, kind: "activity", ...base }).title).toBe("Loading activity…");
  });

  it("uses the real pack title once it is playing, and the pilot title on the bare URL", () => {
    const playing = resolvePilotPackGate({ ...remote, remoteApplied: true, remoteLoading: false, remoteError: null });
    expect(resolvePilotPackHeader({ gate: playing, kind: "quiz", ...base, packTitle: "Colours quiz" })).toEqual({
      title: "Colours quiz",
      subtitle: "Multiple choice · 5 questions",
    });
    const bare = resolvePilotPackGate({ remoteRequested: false, remoteApplied: false, remoteLoading: false, remoteError: null });
    expect(resolvePilotPackHeader({ gate: bare, kind: "quiz", ...base }).title).toBe(base.pilotTitle);
  });
});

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
