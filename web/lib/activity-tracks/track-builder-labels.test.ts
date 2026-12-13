import { describe, expect, it } from "vitest";
import {
  CREATE_CLASS_HREF,
  resolveTrackBuilderAssignAction,
  screenNeedsFilledStage,
  trackSourceLabel,
} from "@/lib/activity-tracks/track-builder-labels";

describe("resolveTrackBuilderAssignAction", () => {
  it("offers a clickable create-class link when the teacher has no classes", () => {
    const action = resolveTrackBuilderAssignAction({ classCount: 0, classLoadError: false, trackAssignable: true, busy: false });
    expect(action).toMatchObject({ kind: "create-class", href: CREATE_CLASS_HREF, label: "Create a class first →" });
  });
  it("makes Assign to class the enabled primary action when a class exists and the track is playable", () => {
    expect(resolveTrackBuilderAssignAction({ classCount: 2, classLoadError: false, trackAssignable: true, busy: false })).toEqual({ kind: "assign", label: "Assign to class", disabled: false, reason: null });
  });
  it("explains why Assign is disabled", () => {
    const notReady = resolveTrackBuilderAssignAction({ classCount: 1, classLoadError: false, trackAssignable: false, busy: false });
    expect(notReady).toMatchObject({ kind: "assign", disabled: true });
    expect(notReady.kind === "assign" && notReady.reason).toMatch(/Finish building/);
    const loadError = resolveTrackBuilderAssignAction({ classCount: 0, classLoadError: true, trackAssignable: true, busy: false });
    expect(loadError).toMatchObject({ kind: "assign", disabled: true });
    expect(loadError.kind === "assign" && loadError.reason).toMatch(/could not be loaded/);
  });
});

describe("track builder plain-English labels", () => {
  it("never surfaces internal source ids", () => {
    expect(trackSourceLabel("vocab_compile")).toBe("Word list");
    expect(trackSourceLabel("fixture")).toBe("Demo sample");
    expect(trackSourceLabel("library")).toBe("Saved activity");
    expect(trackSourceLabel("something_new")).toBe("Activity");
  });
  it("detects activities that need a sized preview stage", () => {
    expect(screenNeedsFilledStage({ type: "interaction", subtype: "flashcards" })).toBe(true);
    expect(screenNeedsFilledStage({ type: "interaction", subtype: "line_match" })).toBe(true);
    expect(screenNeedsFilledStage({ type: "interaction", subtype: "mc_quiz" })).toBe(false);
    expect(screenNeedsFilledStage(null)).toBe(false);
  });
});
