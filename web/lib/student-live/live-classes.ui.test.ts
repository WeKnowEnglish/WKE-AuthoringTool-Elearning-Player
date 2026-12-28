// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { StudentLiveNowStrip } from "@/components/classroom/StudentLiveNowStrip";
import { useStudentLiveSessions } from "./use-student-live-sessions";
import { GET } from "@/app/api/student/live-classes/route";

const fake = vi.hoisted(() => ({
  memberships: vi.fn(),
  liveState: vi.fn(),
  betaClasses: vi.fn(async () => [] as {class_id:string;session_id:string;session_title:string}[]),
  navigate: vi.fn(),
}));
vi.mock('@/lib/beta-live/class-sessions', () => ({listBetaClasses: fake.betaClasses}));
vi.mock("next/cache", () => ({ unstable_noStore: () => {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: fake.navigate }) }));
vi.mock("@/lib/data/student-classes", () => ({
  getStudentClassMemberships: fake.memberships,
  async getStudentClassMembership(id: string) {
    return (await fake.memberships()).find((membership: { classId: string }) => membership.classId === id) ?? null;
  },
}));
vi.mock("@/lib/class-schedule/live-state", () => ({ getClassLiveState: fake.liveState }));

function StudentHome() {
  return createElement(StudentLiveNowStrip, { sessions: useStudentLiveSessions([]) });
}

afterEach(() => { fake.betaClasses.mockResolvedValue([]); vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it("shows an unscheduled class on the open student website and opens the authorized live session", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  fake.memberships.mockResolvedValue([{ classId: "fixture-class", title: "Reading" }]);
  fake.liveState.mockResolvedValue({ phase: "none" });
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (url.startsWith("/api/student/live-classes")) return GET(new Request(`https://example.test${url}`));
    expect(url).toBe("/api/virtual-classroom/join");
    expect(JSON.parse(String(init?.body))).toEqual({ joinCode: "ABC234", nativeClassLinkedSupported:true });
    return Response.json({
      sessionId: "vcs_EXTRA", joinCode: "ABC234", roomId: "fixture-room", userId: "fixture-student",
      displayName: "Fixture student", classId: "fixture-class", landing: "live",
    });
  }));
  const element = document.body.appendChild(document.createElement("div"));
  const root = createRoot(element);
  try {
    await act(async () => root.render(createElement(StudentHome)));
    expect(element.textContent).not.toContain("Join class");
    fake.liveState.mockResolvedValue({
      sessionId: "vcs_EXTRA", joinCode: "ABC234", phase: "live", kind: "extra",
      classPhase: "live", canStudentEnterLive: true, canStudentEnterWaiting: false,
    });
    await act(async () => vi.advanceTimersByTimeAsync(15_000));
    const join = [...element.querySelectorAll("button")].find((button) => button.textContent === "Join class");
    expect(join).toBeDefined();
    await act(async () => join!.click());
    expect(fake.navigate).toHaveBeenCalledWith("/virtual-classroom/vcs_EXTRA");
  } finally {
    await act(async () => root.unmount());
    element.remove();
  }
});

it("finds Beta video through the existing class directory and opens the same room", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  fake.memberships.mockResolvedValue([{classId:"fixture-class",title:"Reading"}]);
  fake.liveState.mockResolvedValue({phase:"live",sessionId:"beta-id",joinCode:""});
  fake.betaClasses.mockResolvedValue([{class_id:"fixture-class",session_id:"beta-id",session_title:"Reading"}]);
  const response = await GET(new Request("https://example.test/api/student/live-classes?classId=fixture-class"));
  const {sessions} = await response.json();
  expect(sessions[0]).toMatchObject({runtime:"beta",landingPath:"/beta-live/beta-id"});
  expect(fake.betaClasses).toHaveBeenCalledWith(["fixture-class"]);
  const element = document.body.appendChild(document.createElement("div"));
  const root = createRoot(element);
  try {
    await act(async () => root.render(createElement(StudentLiveNowStrip,{sessions})));
    const join = [...element.querySelectorAll("button")].find((button) => button.textContent === "Join class");
    await act(async () => join!.click());
    expect(fake.navigate).toHaveBeenCalledWith("/beta-live/beta-id");
  } finally {
    await act(async () => root.unmount());
    element.remove();
  }
});

it("does not read or return live state for a class the account is not enrolled in", async () => {
  fake.memberships.mockResolvedValue([{ classId: "fixture-class", title: "Reading" }]);
  const response = await GET(new Request("https://example.test/api/student/live-classes?classId=other"));
  expect(await response.json()).toEqual({ sessions: [] });
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(fake.liveState).not.toHaveBeenCalled();
});
