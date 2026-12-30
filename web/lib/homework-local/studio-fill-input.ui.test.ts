// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { FillBlanksView } from "@/components/lesson/interactions/FillBlanksView";

it("does not publish deferred empty answers over a homework adapter's first input", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const onAnswersChange = vi.fn();
  try {
    await act(async () => {
      root.render(createElement(FillBlanksView, {
        parsed: { type: "interaction", subtype: "fill_blanks", template: "I __one__.", blanks: [{ id: "one", acceptable: ["learn"] }] },
        muted: true, passed: false, onPass: vi.fn(), onWrong: vi.fn(),
        onAnswersChange,
      }));
    });
    expect(container.querySelector("input")).not.toBeNull();
    // No saved map is a new draft, not an instruction to erase it asynchronously.
    expect(onAnswersChange).not.toHaveBeenCalled();
  } finally {
    await act(() => root.unmount());
    container.remove();
  }
});
