import { describe, expect, it } from "vitest";
import {
  AUTHORING_FLOW_STEPS,
  authoringFlowProgressLabel,
  nextAuthoringFlowStep,
  resolveAuthoringFlowSteps,
} from "@/lib/teacher-ui/authoring-flow-steps";

describe("authoring flow steps", () => {
  it("defines the 3-step teacher journey with real routes", () => {
    expect(AUTHORING_FLOW_STEPS.map((s) => s.title)).toEqual([
      "Word list",
      "Pick activities",
      "Preview & build track",
    ]);
    expect(AUTHORING_FLOW_STEPS[2].href).toBe("/teacher/activity-builder/tracks/new");
    expect(AUTHORING_FLOW_STEPS.every((s) => s.href.startsWith("/teacher/activity-builder/"))).toBe(true);
  });

  it("highlights the active step and leaves the others as plain numbered steps", () => {
    const steps = resolveAuthoringFlowSteps("pick_activities");
    expect(steps.map((s) => s.state)).toEqual(["upcoming", "current", "upcoming"]);
    expect(steps[1].ariaLabel).toBe("Step 2 of 3: Pick activities (current step)");
    expect(steps[0].ariaLabel).toBe("Step 1 of 3: Word list");
  });

  // Regression: /teacher/activity-builder/tracks/new showed green ✓ on steps 1 and 2
  // even though no word list or activities had been picked.
  it("never fakes completion checkmarks just because a later step is open", () => {
    const steps = resolveAuthoringFlowSteps("preview_track");
    expect(steps.map((s) => s.state)).toEqual(["upcoming", "upcoming", "current"]);
    expect(steps.some((s) => s.state === "complete")).toBe(false);
    expect(steps.map((s) => s.ariaLabel).join(" ")).not.toMatch(/\(done\)/);
  });

  it("shows a ✓ only for steps explicitly passed in completedSteps", () => {
    const steps = resolveAuthoringFlowSteps("preview_track", { completedSteps: ["word_list"] });
    expect(steps.map((s) => s.state)).toEqual(["complete", "upcoming", "current"]);
    expect(steps[0].ariaLabel).toBe("Step 1 of 3: Word list (done)");
    expect(
      resolveAuthoringFlowSteps("word_list", { completedSteps: ["pick_activities"] }).map((s) => s.state),
    ).toEqual(["current", "complete", "upcoming"]);
  });

  it("supports an overview with no current step", () => {
    expect(resolveAuthoringFlowSteps(null).every((s) => s.state === "upcoming")).toBe(true);
    expect(authoringFlowProgressLabel(null)).toBe("3 simple steps");
    expect(authoringFlowProgressLabel("preview_track")).toBe("Step 3 of 3");
  });

  it("finds the next step", () => {
    expect(nextAuthoringFlowStep("word_list")?.id).toBe("pick_activities");
    expect(nextAuthoringFlowStep("preview_track")).toBeNull();
  });
});
