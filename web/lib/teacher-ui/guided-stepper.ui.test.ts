// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";

const search = vi.hoisted(() => ({ value: "" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search.value) }));
vi.mock("next/link", () => ({
  default: ({ children, ...props }: Record<string, unknown>) => createElement("a", props, children as never),
}));

import { GuidedAuthoringFlowStepper } from "@/components/teacher/activity-builder/GuidedAuthoringFlowStepper";
import { isGuidedAuthoringFlow, withGuidedFlow } from "@/lib/teacher-ui/authoring-flow-steps";

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe("guided authoring stepper scoping", () => {
  it("parses and builds the guided flag", () => {
    expect(isGuidedAuthoringFlow("1")).toBe(true);
    expect(isGuidedAuthoringFlow(null)).toBe(false);
    expect(withGuidedFlow("/teacher/activity-builder/quizzes")).toBe("/teacher/activity-builder/quizzes?guided=1");
    expect(withGuidedFlow("/x?a=b")).toBe("/x?a=b&guided=1");
  });
  it("stays hidden on direct navigation to New track", async () => {
    search.value = "";
    await act(async () => root.render(createElement(GuidedAuthoringFlowStepper, { current: "preview_track" })));
    expect(container.textContent).toBe("");
    expect(container.textContent).not.toContain("Step 3 of 3");
  });
  it("shows the 3-step guide inside the guided flow and keeps links guided", async () => {
    search.value = "guided=1";
    await act(async () => root.render(createElement(GuidedAuthoringFlowStepper, { current: "preview_track" })));
    expect(container.textContent).toContain("Step 3 of 3");
    const hrefs = Array.from(container.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs.every((href) => href?.endsWith("?guided=1"))).toBe(true);
  });
});
