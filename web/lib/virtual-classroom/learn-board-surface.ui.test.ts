// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
vi.mock("next/dynamic", () => ({ default: (load: () => unknown) => () => createElement("div", null,
  String(load).includes("VirtualClassroomWhiteboardEmbed") ? "Existing whiteboard" : "Other activity") }));
vi.mock("@/lib/virtual-classroom/client/use-classroom-ink", () => ({ useClassroomInk: () => ({
  supported: true, ink: null, error: "", send: vi.fn(),
}) }));
import { VirtualClassroomLearnStage } from "@/components/virtual-classroom/VirtualClassroomLearnStage";
afterEach(() => vi.unstubAllGlobals());
it.each([true, false])("uses the native board even when an old whiteboard reference exists=%s", async (legacyReference) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const node = document.body.appendChild(document.createElement("div")); const root = createRoot(node);
  const noop = vi.fn();
  try {
    await act(async () => root.render(createElement(VirtualClassroomLearnStage, {
      sessionId: "vcs_SYNTHETIC", classId: "", role: "member", userId: "student", displayName: "Synthetic",
      busy: false, learnStage: "whiteboard", learnActivity: null, learnPresentation: null,
      onSetStage: noop, onSetActivity: noop, onSetPresentation: noop,
      members: [], activeActivity: legacyReference ? {kind:'whiteboard',joinCode:'DEMO12',label:'Older board'} : null,
    })));
    expect(node.textContent).not.toContain("Existing whiteboard");
    expect(node.textContent).toContain("Class whiteboard");
  } finally { await act(async () => root.unmount()); node.remove(); }
});
