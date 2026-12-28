// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createClassroomInk } from '@/lib/virtual-classroom/ink';
import { BetaDailyStudyMedia } from "@/components/beta-live/BetaDailyStudyMedia";
import { ClassroomTeachingProvider } from "@/components/virtual-classroom/ClassroomTeachingContext";

const daily = vi.hoisted(() => ({
  create: vi.fn(), join: vi.fn(), destroy: vi.fn(), mute: vi.fn(), camera: vi.fn(),
  share: vi.fn(), stop: vi.fn(), handlers: new Map<string, (event?: unknown) => void>(),
}));
vi.mock("@daily-co/daily-js", () => ({ default: { createCallObject: daily.create } }));

let node: HTMLDivElement;
let dock: HTMLDivElement;
let root: Root;
const tracks = { audio: { state: "off" }, video: { state: "off" }, screenVideo: { state: "off" } };
let remoteScreen: MediaStreamTrack | undefined;
const local = { session_id: "host-session", local: true, user_id: "host", tracks };
const learner = { session_id: "pupil-session", local: false, user_id: "student", user_name: "Learner", tracks };

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })));
  vi.clearAllMocks();
  daily.handlers.clear();
  remoteScreen = undefined;
  daily.join.mockResolvedValue(undefined);
  daily.destroy.mockResolvedValue(undefined);
  daily.create.mockImplementation(() => {
    const instance = {
      join: daily.join, destroy: daily.destroy, setLocalAudio: daily.mute, setLocalVideo: daily.camera,
      startScreenShare: daily.share, stopScreenShare: daily.stop,
      participants: () => ({
        local,
        "pupil-session": learner,
        ...(remoteScreen ? { teacher: {
          ...learner, user_id: "host", user_name: "Teacher", session_id: "teacher",
          tracks: { ...tracks, screenVideo: { state: "playable", track: remoteScreen } },
        } } : {}),
      }),
      on: (name: string, callback: (event?: unknown) => void) => {
        daily.handlers.set(name, callback);
        return instance;
      },
    };
    return instance;
  });
  node = document.body.appendChild(document.createElement("div"));
  dock = document.body.appendChild(document.createElement("div"));
  root = createRoot(node);
});
afterEach(async () => {
  await act(async () => root.unmount());
  node.remove();
  dock.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function render(study: boolean, host = true) {
  await act(async () => root.render(createElement(BetaDailyStudyMedia, {
    study, host, dock, teacherId: "host", roomUrl: "https://example.daily.co/test",
    token: "test-only-token", onReconnect: vi.fn(),
  })));
}
async function click(parent: HTMLElement, label: string) {
  const action = parent.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  if (!action) throw new Error(`Missing ${label}`);
  await act(async () => action.click());
}

describe("Daily Beta Study media", () => {
  it("keeps shared pen controls in the teacher's collapsed video menu without offering them to students", async () => {
    const send = vi.fn().mockResolvedValue(true);
    const children = createElement(BetaDailyStudyMedia, {
      host: true, study: true, dock: null, teacherId: "host", roomUrl: "https://example.daily.co/test",
      token: "test-only-token", onReconnect: vi.fn(), trayHeader: createElement("header", null, "WeKnow English"),
    });
    // eslint-disable-next-line react/no-children-prop -- Typed required children in this .ts fixture.
    await act(async () => root.render(createElement(ClassroomTeachingProvider, { host: true, controller: { ink: createClassroomInk(false), error: "", send }, children })));
    await act(async () => daily.handlers.get("joined-meeting")?.());
    await click(node, "Classroom controls");
    await click(document.body, "Student pens");
    expect(send).toHaveBeenCalledWith({ action: "student_pens", enabled: true });
    await click(document.body, "Teacher pen");
    expect(document.body.querySelector('[aria-label="Teacher pen"]')?.getAttribute("aria-pressed")).toBe("true");
  });
  it("opens working call controls from the self video and preserves the call across layouts", async () => {
    const props = {
      host: true, dock, teacherId:"host", roomUrl:"https://example.daily.co/test",
      token:"test-only-token", onReconnect:vi.fn(),
      trayHeader:createElement("header",null,"WeKnow English"),
    };
    await act(async () => root.render(createElement(BetaDailyStudyMedia,{...props,study:false})));
    await act(async () => daily.handlers.get("joined-meeting")?.());
    const trigger=node.querySelector<HTMLButtonElement>('[data-self] button[aria-label="Classroom controls"]')!;
    expect(trigger).not.toBeNull();
    expect(node.querySelector('[aria-label="Turn microphone on"]')).toBeNull();
    await act(async () => trigger.click());
    await click(document.body,"Turn microphone on");
    await click(document.body,"Turn camera on");
    expect(daily.mute).toHaveBeenCalledWith(true);
    expect(daily.camera).toHaveBeenCalledWith(true);
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"})));
    expect(document.body.querySelector('[role="group"][aria-label="Classroom controls"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    await act(async () => root.render(createElement(BetaDailyStudyMedia,{...props,study:true})));
    expect(dock.querySelector('[data-camera-tile] button[aria-label="Classroom controls"]')).toBeNull();
    expect(dock.querySelector('[aria-label="Turn microphone on"]')).not.toBeNull();
    expect(dock.textContent).toContain('Teacher tools');
    expect(daily.join).toHaveBeenCalledOnce();
    expect(daily.destroy).not.toHaveBeenCalled();
  });

  it("takes a teacher share out of the learner gallery and restores it when sharing stops", async () => {
    vi.stubGlobal("MediaStream", class {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const onBetaCall = vi.fn();
    const onBetaShareFocus = vi.fn();
    const ink = createClassroomInk(true);
    ink.screen = { id: "fixture", strokes: [] };
    await act(async () => root.render(createElement(BetaDailyStudyMedia, {
      study: true, host: false, dock: null, teacherId: "host", roomUrl: "https://example.daily.co/test",
      token: "test-only-token", onReconnect: vi.fn(), onBetaCall, onBetaShareFocus,
      betaInk: { ink, error: "", send: vi.fn() },
    })));
    expect(daily.create).toHaveBeenCalledWith({ startAudioOff: true, startVideoOff: false });
    await act(async () => daily.handlers.get("joined-meeting")?.());
    expect(onBetaCall).toHaveBeenCalledWith(expect.anything());
    remoteScreen = { getSettings: () => ({ width: 1920, height: 1080 }) } as MediaStreamTrack;
    await act(async () => daily.handlers.get("participant-updated")?.());
    expect(node.querySelector('[aria-label="Shared screen"]')).toBeNull();
    expect(document.body.querySelector('[data-focused-share] video')).not.toBeNull();
    expect(document.body.querySelector('[aria-label="Floating classroom video"] [aria-label="Pen on shared screen"]')).not.toBeNull();
    expect(onBetaShareFocus).toHaveBeenLastCalledWith(true);
    remoteScreen = undefined;
    await act(async () => daily.handlers.get("participant-updated")?.());
    expect(document.body.querySelector('[data-focused-share]')).toBeNull();
    expect(document.body.querySelector('[aria-label="Floating classroom video"]')).toBeNull();
    expect(onBetaShareFocus).toHaveBeenLastCalledWith(false);
    expect(daily.join).toHaveBeenCalledOnce();
  });

  it("moves a teacher's own tile and controls into Study without rejoining Daily", async () => {
    await render(false);
    expect(daily.create).toHaveBeenCalledWith({ startAudioOff: true, startVideoOff: true });
    expect(daily.join).toHaveBeenCalledWith({ url: "https://example.daily.co/test", token: "test-only-token" });
    await act(async () => daily.handlers.get("joined-meeting")?.());
    expect(node.textContent).toContain("You");
    expect(node.textContent).toContain("Learner");
    expect(dock.textContent).toBe("");

    await render(true);
    expect(dock.textContent).toContain("You");
    expect(node.textContent).toContain("Learner");
    expect(node.textContent).not.toContain("You");
    await click(dock, "Turn microphone on");
    await click(dock, "Turn camera on");
    await click(dock, "Share screen");
    expect(daily.mute).toHaveBeenCalledWith(true);
    expect(daily.camera).toHaveBeenCalledWith(true);
    expect(daily.share).toHaveBeenCalledOnce();
    await act(async () => daily.handlers.get("local-screen-share-started")?.());
    expect(dock.textContent).toContain("Sharing your screen");
    await click(dock, "Stop sharing");
    expect(daily.stop).toHaveBeenCalledOnce();

    await render(false);
    expect(node.textContent).toContain("Sharing your screen");
    expect(dock.textContent).toBe("");
    expect(daily.join).toHaveBeenCalledOnce();
    expect(daily.destroy).not.toHaveBeenCalled();
  });

  it("leaves learner screen sharing unavailable and surfaces a disconnected call", async () => {
    await render(true, false);
    await act(async () => daily.handlers.get("joined-meeting")?.());
    expect(node.querySelector('button[aria-label="Share screen"]')).toBeNull();
    expect(node.querySelector('button[aria-label="Turn camera on"]')).not.toBeNull();
    expect(dock.textContent).toBe("");
    await act(async () => daily.handlers.get("left-meeting")?.());
    expect(node.textContent).toContain("Reconnect video");
  });
});
