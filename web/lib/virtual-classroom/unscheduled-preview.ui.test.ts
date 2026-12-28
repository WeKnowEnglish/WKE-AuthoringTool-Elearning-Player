// @vitest-environment jsdom
import { act, createElement, useState } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as issueDailyToken } from "@/app/api/virtual-classroom/[sessionId]/daily/token/route";
import { VirtualClassroomClassPanel } from "@/components/teacher/VirtualClassroomClassPanel";
import { DailyVideoDock } from "@/components/virtual-classroom/daily/DailyVideoDock";
import { applyInkCommand, createClassroomInk, type ClassroomInk } from "@/lib/virtual-classroom/ink";
import { getVirtualClassroomContext } from "@/lib/virtual-classroom/client-context";

const mocks = vi.hoisted(() => ({
  push: vi.fn(), refresh: vi.fn(), authorize: vi.fn(), session: vi.fn(),
  issue: vi.fn(), createCall: vi.fn(), createFrame: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }) }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/env/daily-server", () => ({ isDailyEnabled: () => true }));
vi.mock("@/lib/daily/authorize-token", () => ({ authorizeDailyMeetingToken: mocks.authorize }));
vi.mock("@/lib/daily/session-room", () => ({ getVirtualClassroomSessionWithDaily: mocks.session }));
vi.mock("@/lib/daily/tokens", () => ({ createDailyMeetingToken: mocks.issue }));
vi.mock("@/lib/daily/rate-limit", () => ({ allowDailyTokenRequest: () => true }));
vi.mock("@daily-co/daily-js", () => ({ default: {
  createCallObject: mocks.createCall, createFrame: mocks.createFrame,
} }));

const sessionId = "vcs_SYNTHETIC";
const roomUrl = "https://test.daily.co/class";
const preview = "https://preview.weknowenglish.online";
const session = {
  id: sessionId, classId: "fixture-class", createdBy: "fixture-teacher", sessionKind: "extra",
  status: "active", dailyRoomName: "fixture-room", dailyRoomUrl: roomUrl, recordingEnabled: true,
};
const tokenPath = `/api/virtual-classroom/${sessionId}/daily/token`;
const hostPath = "/api/virtual-classroom/class/fixture-class/host";
let element: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let hostBody: unknown;
let classInk: ClassroomInk;
let inkVersion: number;
const inkPath = `/api/virtual-classroom/${sessionId}/ink`;

function fakeDaily() {
  const listeners = new Map<string, Set<(value?: unknown) => void>>();
  const emit = (name: string, value?: unknown) => listeners.get(name)?.forEach((handler) => handler(value));
  const off = { state: "off" };
  const tracks = { audio: off, video: off, screenVideo: off as { state: string; persistentTrack?: unknown }, screenAudio: off };
  const screenTrack = { getSettings: () => ({ width: 1280, height: 720 }) };
  const local = { local: true, session_id: "daily-host", user_id: "fixture-teacher", tracks, screen: false };
  const call = {
    on(name: string, handler: () => void) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name)!.add(handler);
      return call;
    },
    off(name: string, handler: () => void) { listeners.get(name)?.delete(handler); return call; },
    isDestroyed: () => false,
    participants: () => ({ local, learner: { session_id: "daily-learner", user_id: "fixture-learner", user_name: "Fixture learner", tracks } }),
    join: vi.fn(async () => { emit("joined-meeting"); }),
    destroy: vi.fn(async () => {}),
    setLocalAudio: vi.fn(),
    setLocalVideo: vi.fn(),
    startScreenShare: vi.fn(() => {
      local.screen = true;
      tracks.screenVideo = { state: "playable", persistentTrack: screenTrack };
      emit("participant-updated", { participant: local });
    }),
    stopScreenShare: vi.fn(() => { local.screen = false; tracks.screenVideo = off; emit("participant-updated", { participant: local }); }),
  };
  return call;
}

beforeEach(() => {
  vi.clearAllMocks();
  hostBody = undefined;
  classInk = createClassroomInk(false);
  inkVersion = 1;
  vi.stubGlobal("MediaStream", class {});
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubEnv("APP_ORIGIN", preview);
  vi.stubEnv("NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT", "true");
  vi.stubEnv("NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA", "true");
  window.sessionStorage.clear();
  mocks.authorize.mockResolvedValue({ ok: true, userId: "fixture-teacher", displayName: "Fixture teacher", role: "teacher" });
  mocks.session.mockResolvedValue(session);
  mocks.issue.mockImplementation(async (input) => ({ ...input, token: "fixture-token" }));
  vi.stubGlobal("fetch", vi.fn(async (url: string, options?: RequestInit) => {
    if (url === hostPath) {
      hostBody = JSON.parse(String(options?.body));
      return Response.json({
        sessionId, joinCode: "ABC234", roomId: "fixture-room", classId: session.classId,
        userId: session.createdBy, classPhase: "live",
      });
    }
    if (url === inkPath) {
      if (options?.method === "POST") {
        const next = applyInkCommand(classInk, "host", JSON.parse(String(options.body)));
        if (!next) return Response.json({ error: "Forbidden" }, { status: 403 });
        classInk = next;
        inkVersion += 1;
      }
      return Response.json({ ink: classInk, version: inkVersion });
    }
    if (url === tokenPath) {
      return issueDailyToken(new Request(preview + url, { method: "POST", body: options?.body }), {
        params: Promise.resolve({ sessionId }),
      });
    }
    if (url.endsWith("/live-state")) return Response.json({ phase: "none", classPhase: null, sessionId: null });
    return Response.json({ ok: true });
  }));
  element = document.body.appendChild(document.createElement("div"));
  root = createRoot(element);
});

afterEach(async () => {
  await act(async () => root.unmount());
  element.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function Room() {
  const [layout, setLayout] = useState<"stage" | "dock">("stage");
  const [dock, setDock] = useState<HTMLDivElement | null>(null);
  const context = getVirtualClassroomContext()!;
  return createElement("div", null,
    createElement(DailyVideoDock, {
      sessionId: context.sessionId, userId: context.userId, isHost: true,
      layout, sessionEnded: false, studyDock: dock,
      onExitToLearn: () => setLayout("dock"), onEnterMeeting: () => setLayout("stage"),
    }),
    createElement("div", { "data-test-dock": true, ref: setDock }),
  );
}

async function click(label: string) {
  const button = [...document.querySelectorAll("button")]
    .find((candidate) => (candidate.getAttribute("aria-label") ?? candidate.textContent) === label);
  expect(button, label).toBeDefined();
  await act(async () => button!.click());
}

async function confirmUnscheduledLaunch() {
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
  await click("Start unscheduled class");
  expect(hostBody).toBeUndefined();
  const dialog = document.querySelector('[role="alertdialog"]');
  expect(dialog).toBeTruthy();
  const confirm = [...dialog!.querySelectorAll("button")].find(button => button.textContent === "Start unscheduled class");
  expect(confirm).toBeDefined();
  await act(async () => confirm!.click());
}

it("takes the teacher’s unscheduled class launch into the new Daily view on the same class session", async () => {
  const call = fakeDaily();
  mocks.createCall.mockReturnValue(call);
  await act(async () => root.render(createElement(VirtualClassroomClassPanel, { classId: session.classId, archived: false })));
  await confirmUnscheduledLaunch();
  expect(hostBody).toMatchObject({ mode: "extra" });
  expect(mocks.push).toHaveBeenCalledWith(`/teacher/virtual-classroom/${sessionId}`);
  expect(getVirtualClassroomContext()).toMatchObject({ classId: session.classId, sessionId, role: "host" });

  await act(async () => root.render(createElement(Room)));
  await act(async () => vi.dynamicImportSettled());
  expect(element.querySelector('[data-media-phase="joined"]'), element.textContent ?? "").toBeTruthy();
  expect(mocks.createFrame).not.toHaveBeenCalled();
  expect(call.join).toHaveBeenCalledWith({ url: roomUrl, token: "fixture-token" });
  expect(element.textContent).toContain("Stop record");
  expect(element.querySelector('[aria-label="Teacher meeting controls"]')).toBeTruthy();
  expect(document.body.textContent).toContain("Keep off");
  expect(call.setLocalAudio).not.toHaveBeenCalled();
  expect(call.setLocalVideo).not.toHaveBeenCalled();
  await click("Enable camera and mic");
  expect(call.setLocalAudio).toHaveBeenCalledWith(true);
  expect(call.setLocalVideo).toHaveBeenCalledWith(true);
  await click("Share screen");
  expect(call.startScreenShare).toHaveBeenCalledOnce();
  expect(document.querySelector("[data-focused-share]")).toBeTruthy();
  expect(element.querySelector('[data-media-phase="joined"]'), element.textContent ?? "").toBeTruthy();
  const dock = element.querySelector("[data-test-dock]")!;
  expect(dock.textContent).toBe("");
  const floating = document.querySelector('[aria-label="Floating classroom video"]')!;
  expect(floating.textContent).toContain("Fixture learner");
  expect(floating.textContent).toContain("You");
  expect(floating.textContent).toContain("Stop recording");
  const screenPen = floating.querySelector<HTMLButtonElement>('[aria-label="Pen on shared screen"]')!;
  expect(screenPen.disabled).toBe(false);
  await act(async () => screenPen.click());
  expect(screenPen.getAttribute("aria-pressed")).toBe("true");
  const canvas = document.querySelector<SVGSVGElement>('[aria-label="Draw on shared screen"]')!;
  expect(canvas).toBeTruthy();
  expect(element.querySelector("[data-class-study-video]")).toBeNull();
  canvas.setPointerCapture = vi.fn();
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
  await act(async () => {
    for (const [type, x, y] of [["pointerdown", 20, 10], ["pointermove", 160, 70], ["pointerup", 160, 70]] as const) {
      const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
      Object.defineProperty(event, "pointerId", { value: 1 });
      canvas.dispatchEvent(event);
    }
  });
  expect(classInk.screen?.strokes[0]?.points).toEqual([[100, 100], [800, 700]]);
  expect(classInk.board.strokes).toEqual([]);

  await act(async () => floating.querySelector<HTMLButtonElement>('[aria-label="Student pens"]')!.click());
  expect(classInk.studentPens).toBe(true);
  await act(async () => floating.querySelector<HTMLButtonElement>('[aria-label="Stop screen share"]')!.click());
  expect(call.stopScreenShare).toHaveBeenCalledOnce();
  expect(document.querySelector('[aria-label="Floating classroom video"]')).toBeNull();
  expect(classInk.screen).toBeNull();
  await click("Learn");
  expect(element.querySelector("[data-class-study-video]")).toBeTruthy();
  expect(dock.textContent).toContain("You");
  expect(call.join).toHaveBeenCalledOnce();
  expect(call.destroy).not.toHaveBeenCalled();
});

it("requires existing authorization and shares the renderer across scheduled and production rooms", async () => {
  const requestToken = () => issueDailyToken(new Request(preview + tokenPath, { method: "POST" }), {
    params: Promise.resolve({ sessionId }),
  });
  mocks.authorize.mockResolvedValueOnce({ ok: false, status: 403, code: "not_enrolled", message: "Not enrolled" });
  expect((await requestToken()).status).toBe(403);
  expect(mocks.issue).not.toHaveBeenCalled();
  mocks.authorize.mockResolvedValue({ ok: true, userId: "fixture-learner", displayName: "Fixture learner", role: "student" });
  expect(await (await requestToken()).json()).toMatchObject({ role: "student", customMedia: { teacherId: session.createdBy } });
  expect(mocks.issue).toHaveBeenLastCalledWith(expect.objectContaining({ role: "student", resume: { audioOff: true, videoOff: false } }));
  mocks.session.mockResolvedValueOnce({ ...session, sessionKind: "scheduled" });
  expect(await (await requestToken()).json()).toHaveProperty("customMedia");
  vi.stubEnv("APP_ORIGIN", "https://weknowenglish.online");
  expect(await (await requestToken()).json()).toHaveProperty("customMedia");
});

it("follows the existing class's Beta room without creating legacy session context", async () => {
  const betaId = "10000000-0000-4000-8000-000000000001";
  vi.mocked(fetch).mockImplementation(async (url) => String(url) === hostPath
    ? Response.json({ sessionId: betaId, runtime: "beta" })
    : Response.json({ phase: "none", classPhase: null, sessionId: null }));
  await act(async () => root.render(createElement(VirtualClassroomClassPanel, { classId: session.classId, archived: false })));
  await confirmUnscheduledLaunch();
  expect(mocks.push).toHaveBeenCalledWith(`/beta-live/${betaId}`);
  expect(getVirtualClassroomContext()).toBeNull();
});
