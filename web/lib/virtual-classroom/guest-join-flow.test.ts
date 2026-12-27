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
vi.mock("@liveblocks/react/suspense", () => ({
  useStorage: (select: (root: unknown) => unknown) => select({ runtime: fixture.session }),
  useBroadcastEvent: () => vi.fn(),
  useEventListener: vi.fn(),
}));
vi.mock("@/components/virtual-classroom/VirtualClassroomLiveProvider", () => ({
  VirtualClassroomLiveProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/virtual-classroom/VirtualClassroomRoomShell", () => ({
  VirtualClassroomRoomShell: ({ children }: { children: ReactNode }) => children,
  ClassroomConnectionStatus: () => null,
}));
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
  it("shares the code link, requires sign-in, and admits the matching student account", async () => {
    await visit(hostPath, await HostPage());
    await click("Start one-off Virtual Classroom");
    expect(fixture.router.push).toHaveBeenLastCalledWith(teacherRoomPath);

    await visit(teacherRoomPath, await TeacherRoomPage());
    expect(container.querySelector("summary")?.parentElement?.parentElement?.textContent).toContain("At the MarketLive");
    await click("Join");
    expect(container.querySelector("details")?.open).toBe(true);
    expect(container.querySelector("details code")?.textContent).toBe(fixture.session.joinCode);
    await click("Copy join link");
    const link = new URL(fixture.copy.mock.calls[0][0]);
    expect(link.pathname).toBe("/virtual-classroom/join");
    expect(link.searchParams.get("code")).toBe(fixture.session.joinCode);
    expect(container.querySelector("details [role=status]")?.textContent).toContain("Join link copied.");

    sessionStorage.clear();
    fixture.auth.mockResolvedValue({ data: { user: null } });
    const props = { searchParams: Promise.resolve({ code: fixture.session.joinCode }) };
    await expect(JoinPage(props)).rejects.toThrow("Redirect to /login?next=");
    const anonymous = await joinClassroom(new Request("http://localhost/api/virtual-classroom/join", {
      method: "POST", body: JSON.stringify({ joinCode: fixture.session.joinCode, displayName: "Forged Guest" }),
    }));
    expect(anonymous.status).toBe(401);
    expect(fixture.ensureMember).not.toHaveBeenCalled();

    fixture.auth.mockResolvedValue({ data: { user: { id: "fixture-student", app_metadata:{role:"student"}, user_metadata:{display_name:"Fixture Student"} } } });
    await visit(link.pathname, await JoinPage(props));
    expect(container.querySelector<HTMLInputElement>('input[placeholder="ABC234"]')?.value).toBe(fixture.session.joinCode);
    expect(container.textContent).not.toContain("Display name");
    await click("Enter classroom");
    expect(fixture.ensureMember).toHaveBeenCalledWith(expect.objectContaining({
      userId: "fixture-student", displayName: "Fixture Student", role: "member",
    }));
    expect(fixture.router.push).toHaveBeenLastCalledWith(guestRoomPath);
    await visit(guestRoomPath, await GuestRoomPage({params:Promise.resolve({sessionId:fixture.session.id})}));
    expect(container.querySelector("[data-classroom-shell]")).not.toBeNull();
    expect(container.querySelector("summary")).toBeNull();
  });

  it("offers the join panel while the standalone host connects video", async () => {
    fixture.dailyPhase = "connecting";
    setVirtualClassroomContext(hostContext);
    await visit(teacherRoomPath, await TeacherRoomPage());
    await click("Join");
    expect(container.querySelector("details code")?.textContent).toBe(fixture.session.joinCode);
  });

  it("omits guest controls for a class-linked host and rejects a signed-out join", async () => {
    fixture.session.classId = "fixture-class";
    setVirtualClassroomContext({ ...hostContext, classId: fixture.session.classId });
    await visit(teacherRoomPath, await TeacherRoomPage());
    expect(container.querySelector("summary")).toBeNull();
    expect(container.textContent).not.toContain("Classroom code");

    fixture.auth.mockResolvedValue({ data: { user: null } });
    const response = await joinClassroom(new Request("http://localhost/api/virtual-classroom/join", {
      method: "POST",
      body: JSON.stringify({ joinCode: fixture.session.joinCode, displayName: "Fixture Guest" }),
    }));
    expect(response.status).toBe(401);
    expect(fixture.ensureMember).not.toHaveBeenCalled();
  });
});
