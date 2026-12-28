// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { ActivityCompletionSummary } from "@/components/lesson/ActivityCompletionSummary";

vi.mock("next/link", async () => {
  const { createElement } = await import("react");
  return { default: (props: Record<string, unknown>) => createElement("a", props) };
});

describe("voluntary activity completion", () => {
  it("focuses the summary, makes contextual Done primary and preserves optional replay without claiming server persistence", async () => {
    Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
    const container=document.createElement("div");
    document.body.append(container);
    const root=createRoot(container);
    const replay=vi.fn();
    try {
      await act(async()=>root.render(createElement(ActivityCompletionSummary,{
        activityTitle:"Mia's Morning", doneHref:"/primary?nav=learn", onPracticeAgain:replay
      })));
      expect(container.querySelector("[data-activity-completion]")).toBeTruthy();
      expect(document.activeElement?.textContent).toBe("Nice work!");
      expect(container.querySelector("a")?.getAttribute("href")).toBe("/primary?nav=learn");
      expect(container.querySelector("a")?.textContent).toBe("Done");
      expect(container.textContent).toContain("Activity complete");
      expect(container.textContent).not.toMatch(/progress saved|submitted|saved for your teacher/i);
      await act(async()=>container.querySelector("button")?.click());
      expect(replay).toHaveBeenCalledOnce();
    } finally {
      await act(async()=>root.unmount());
      container.remove();
    }
  });
});
