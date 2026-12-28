// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HostPage from "@/app/teacher/(secure)/virtual-classroom/host/page";
import TeacherRoomPage from "@/app/teacher/(secure)/virtual-classroom/[sessionId]/page";
import JoinPage from "@/app/virtual-classroom/join/page";
import GuestRoomPage from "@/app/virtual-classroom/[sessionId]/page";
import { POST as joinClassroom } from "@/app/api/virtual-classroom/join/route";
import { setVirtualClassroomContext } from "@/lib/virtual-classroom/client-context";

const fixture = vi.hoisted(() => {
  const joinCode = "ABC234";
  const session = {
    id: "vcs_ABC234",
    joinCode,
    liveblocksRoomId: "fixture-room",
    classId: null as string | null,
    classPhase: "live",
    title: "At the Market",
    status: "active",
  };
  const teacher = {
    id: "fixture-teacher",
    app_metadata: { role: "teacher", teacher_tier: "plus", teacher_access_status: "approved" },
  };
  return {
    session,
    teacher,
    auth: vi.fn(),
    ensureMember: vi.fn(),
    copy: vi.fn(),
    router: { push: vi.fn(), replace: vi.fn() },
    dailyPhase: "joined",
  };
});

vi.mock("next/navigation", () => ({ useRouter: () => fixture.router, redirect: (path: string) => { throw new Error("Redirect to " + path); } }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/components/virtual-classroom/useLobbyPresence", () => ({ useLobbyPresence: vi.fn() }));
vi.mock("@/components/virtual-classroom/useClassroomRealtimeShadowPresence", () => ({
  useClassroomRealtimeShadowPresence: () => ({ enabled: false }),
}));
vi.mock("@/components/virtual-classroom/daily/useDailyCall", () => ({
  useDailyCall: () => ({ phase: fixture.dailyPhase, setExpanded: vi.fn() }),
}));
vi.mock("@/components/collab-diagnostics/CollabDiagnosticsPanel", () => ({
  CollabDiagnosticsPanel: () => null,
}));
vi.mock("@/lib/virtual-classroom/server/session", () => ({
  getVirtualClassroomSessionByJoinCode: async (code: string) =>
    code === fixture.session.joinCode ? fixture.session : null,
}));
vi.mock("@/lib/virtual-classroom/server/liveblocks-session", () => ({ ensureVcMember: fixture.ensureMember }));
vi.mock("@/lib/virtual-classroom/server/runtime-snapshot", () => ({ getClassroomRuntimeSnapshot: async () => null }));
vi.mock("@/lib/env/liveblocks-server", () => ({ assertLiveblocksSecret: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: fixture.auth } }) }));
vi.mock("@/lib/whiteboard/product/access", () => ({
  requireWhiteboardStudent: async () => { throw new Error("Sign in with an enrolled account."); },
}));

const hostPath = "/teacher/virtual-classroom/host";
const teacherRoomPath = `/teacher/virtual-classroom/${fixture.session.id}`;
const guestRoomPath = `/virtual-classroom/${fixture.session.id}`;
const hostContext = {
  sessionId: fixture.session.id,
  joinCode: fixture.session.joinCode,
  roomId: fixture.session.liveblocksRoomId,
  classId: "",
  displayName: "Teacher",
  userId: fixture.teacher.id,
  role: "host" as const,
};

let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
  vi.clearAllMocks();
  window.name = 'wke-classroom-guest-flow-test';
  vi.spyOn(window, 'open').mockReturnValue(null);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubEnv("NEXT_PUBLIC_CLASSROOM_REALTIME_SHADOW", "false");
  vi.stubEnv("VIRTUAL_CLASSROOM_COOKIE_SECRET", "local-test-cookie-signing-secret");
  fixture.session.classId = null;
  fixture.dailyPhase = "joined";
  fixture.auth.mockResolvedValue({ data: { user: fixture.teacher } });
  fixture.copy.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: fixture.copy } });
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    switch (url) {
      case "/api/virtual-classroom/host":
        expect(JSON.parse(String(init?.body))).toMatchObject({ classId: null });
        return Response.json(hostContext);
      case "/api/virtual-classroom/join":
        return joinClassroom(new Request(new URL(url, window.location.origin), init));
      case `/api/virtual-classroom/${fixture.session.id}/tools`:
        return Response.json({});
      default:
        throw new Error(`Unexpected test request: ${url}`);
    }
  }));
  sessionStorage.clear();
  container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  Reflect.deleteProperty(navigator, "clipboard");
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  window.name = '';
  vi.restoreAllMocks();
});

async function visit(path: string, page: ReactNode) {
  window.history.replaceState({}, "", path);
  await act(async () => root.render(page));
}

async function click(label: string) {
  const element = Array.from(container.querySelectorAll<HTMLElement>("button, summary"))
    .find((button) => button.textContent?.trim() === label);
  if (!element) throw new Error(`Missing control: ${label}`);
  await act(async () => element.click());
}

describe("standalone signed-in classroom joining", () => {
  it("starts from the signed-in host and directs a signed-out member to login", async()=>{
    await visit(hostPath,await HostPage());await click("Start one-off Virtual Classroom");
    expect(fixture.router.push).toHaveBeenLastCalledWith(teacherRoomPath);
    fixture.auth.mockResolvedValue({data:{user:null}});
    const props={searchParams:Promise.resolve({code:fixture.session.joinCode})};
    await expect(JoinPage(props)).rejects.toThrow("Redirect to /login?next=");
    const result=await joinClassroom(new Request("http://localhost/api/virtual-classroom/join",{method:"POST",body:JSON.stringify({joinCode:fixture.session.joinCode,displayName:"Forged"})}));
    expect(result.status).toBe(401);
  });
  it("does not permit a signed-in learner to join an old unmarked classroom",async()=>{
    fixture.auth.mockResolvedValue({data:{user:{id:"fixture-student",app_metadata:{role:"student"}}}});
    const result=await joinClassroom(new Request("http://localhost/api/virtual-classroom/join",{method:"POST",body:JSON.stringify({joinCode:fixture.session.joinCode})}));
    expect(result.status).toBe(410);expect(fixture.ensureMember).not.toHaveBeenCalled();
  });
});
