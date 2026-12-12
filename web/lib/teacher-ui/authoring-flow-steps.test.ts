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

  it("marks earlier steps done, the active step current and later steps upcoming", () => {
    const steps = resolveAuthoringFlowSteps("pick_activities");
    expect(steps.map((s) => s.state)).toEqual(["complete", "current", "upcoming"]);
    expect(steps[1].ariaLabel).toBe("Step 2 of 3: Pick activities (current step)");
    expect(steps[0].ariaLabel).toBe("Step 1 of 3: Word list (done)");
  });

  it("respects explicit completed / incomplete overrides", () => {
    expect(
      resolveAuthoringFlowSteps("preview_track", { incomplete: ["word_list"] }).map((s) => s.state),
    ).toEqual(["upcoming", "complete", "current"]);
    expect(
      resolveAuthoringFlowSteps("word_list", { completed: ["pick_activities"] }).map((s) => s.state),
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
