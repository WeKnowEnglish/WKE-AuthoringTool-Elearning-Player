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
it.each([true, false])("preserves existing whiteboard content when live=%s", async (whiteboardLive) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const node = document.body.appendChild(document.createElement("div")); const root = createRoot(node);
  const noop = vi.fn();
  try {
    await act(async () => root.render(createElement(VirtualClassroomLearnStage, {
      sessionId: "vcs_SYNTHETIC", classId: "", role: "member", userId: "student", displayName: "Synthetic",
      busy: false, learnStage: "whiteboard", learnActivity: null, learnPresentation: null,
      whiteboardLive, whiteboardJoinCode: whiteboardLive ? "DEMO12" : null,
      onSetStage: noop, onSetActivity: noop, onSetPresentation: noop, onAnnotatePresentation: noop,
      onLaunchWhiteboard: async () => null, studentPensEnabled: false, onToggleStudentPens: noop,
      members: [], activeActivity: null,
    })));
    expect(node.textContent?.includes("Existing whiteboard")).toBe(whiteboardLive);
    expect(node.textContent?.includes("Class whiteboard")).toBe(!whiteboardLive);
  } finally { await act(async () => root.unmount()); node.remove(); }
});
