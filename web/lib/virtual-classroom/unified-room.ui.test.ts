// @vitest-environment jsdom
import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ClassroomRoom } from "@/components/virtual-classroom/ClassroomRoom";
import { DailyVideoDock } from "@/components/virtual-classroom/daily/DailyVideoDock";
import { createClassroomInk } from "./ink";

const state = vi.hoisted(() => ({ hook: {} as Record<string, unknown>, leave: vi.fn(), end: vi.fn() }));
vi.mock("@/components/virtual-classroom/daily/useDailyCall", () => ({ useDailyCall: () => state.hook }));
let node: HTMLDivElement, root: Root;
let props: { host: boolean; study: boolean; guest: boolean };
let handlers: Map<string, () => void>;
let screen: MediaStreamTrack | undefined;
const tracks = { audio: { state: "off" }, video: { state: "off" }, screenVideo: { state: "off" } };
function Harness() {
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  return createElement(ClassroomRoom, { host: props.host, view: props.study ? "learn" : "meeting" },
    createElement(DailyVideoDock, {
      sessionId: "vcs_FIXTURE", userId: "synthetic", isHost: props.host, sessionEnded: false,
      layout: props.study ? "dock" : "stage", studyDock: dock,
      guestJoin: props.guest ? { joinCode: "DEMO12", title: "Speaking" } : undefined,
      onExitToLearn: props.host ? vi.fn() : undefined,
      onEnterMeeting: props.host ? vi.fn() : undefined,
      onEndSession: props.host ? state.end : undefined, onLeaveClassroom: state.leave,
    }),
    createElement("main", { "data-class-activity": true }, "Existing activity"),
    props.host ? createElement("div", { "data-class-study-dock": true, ref: setDock }) : null);
}
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubGlobal("MediaStream", class {});
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.clearAllMocks(); sessionStorage.clear(); screen = undefined; handlers = new Map();
  props = { host: true, study: true, guest: true };
  const call = {
    on: (name: string, fn: () => void) => { handlers.set(name, fn); return call; },
    off: () => call, isDestroyed: () => false,
    participants: () => ({
      local: { local: true, session_id: "self", user_id: "synthetic", tracks },
      other: { local: false, session_id: "other", user_id: "teacher", user_name: "Participant", tracks: {
        ...tracks, screenVideo: screen ? { state: "playable", track: screen } : tracks.screenVideo,
      } },
    }),
  };
  const ink = createClassroomInk(true); ink.screen = { id: "fixture", strokes: [] };
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ink, version: 1 })));
  state.hook = { phase: "joined", customMedia: { teacherId: "teacher", recording: true, transcribing: true },
    customCall: call, containerRef: { current: null }, reconnecting: false,
    setExpanded: vi.fn(), connect: vi.fn(), requestFullscreen: vi.fn(), retryProbe: vi.fn(), cancelRecovery: vi.fn() };
  node = document.body.appendChild(document.createElement("div")); root = createRoot(node);
});
afterEach(async () => { await act(async () => root.unmount()); node.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
async function render() { await act(async () => root.render(createElement(Harness))); }

it("keeps host guest access and active recording stop controls beside the shared header", async () => {
  await render();
  expect(node.querySelector('[role="img"][aria-label="WeKnow English"][data-wke-brand="canonical"]')).not.toBeNull();
  expect(node.textContent).toContain("Classroom code");
  expect(node.textContent).toContain("DEMO12");
  expect(node.querySelector('[aria-label="Teacher self preview and call controls"]')).not.toBeNull();
  expect(node.textContent).toContain("Stop recording");
  expect(node.textContent).toContain("Stop transcript");
  await act(async () => node.querySelector<HTMLButtonElement>('[aria-label="Leave classroom"]')!.click());
  expect(state.leave).toHaveBeenCalledOnce(); expect(state.end).not.toHaveBeenCalled();
});
it("keeps guest controls out of enrolled rooms and learner views", async () => {
  props.guest = false; await render(); expect(node.textContent).not.toContain("Classroom code");
  props.host = false; props.guest = true; await render();
  expect(node.textContent).not.toContain("Classroom code");
  expect(node.querySelector('[data-class-study-dock]')).toBeNull();
});
it("keeps recording and transcription visible to learners without host Stop permissions", async () => {
  props.host = false; props.guest = false; await render();
  expect(node.textContent).toContain("Recording"); expect(node.textContent).toContain("Transcribing");
  expect(node.textContent).not.toContain("Stop recording");
  await act(async () => { handlers.get("recording-stopped")?.(); handlers.get("transcription-stopped")?.(); });
  expect(node.textContent).not.toContain("Recording"); expect(node.textContent).not.toContain("Transcribing");
  await act(async () => handlers.get("recording-started")?.());
  expect(node.textContent).toContain("Recording");
});
it("uses the same media element across Meeting/Learn and focuses a received share outside the gallery", async () => {
  props.host = false; props.guest = false; props.study = false; await render();
  const media = node.querySelector('[data-compact-media]');
  props.study = true; await render(); expect(node.querySelector('[data-compact-media]')).toBe(media);
  screen = { getSettings: () => ({ width: 1920, height: 1080 }) } as MediaStreamTrack;
  await act(async () => handlers.get("participant-updated")?.());
  expect(node.querySelector('[aria-label="Shared screen"]')).toBeNull();
  expect(document.body.querySelector('[data-focused-share] video')).not.toBeNull();
  expect(document.body.querySelector('[aria-label="Floating classroom video"]')).not.toBeNull();
  expect(node.querySelector('[data-compact-room]')?.hasAttribute("inert")).toBe(true);
  screen = undefined; await act(async () => handlers.get("participant-updated")?.());
  expect(document.body.querySelector('[data-focused-share]')).toBeNull();
  expect(node.querySelector('[data-compact-room]')?.hasAttribute("inert")).toBe(false);
});
