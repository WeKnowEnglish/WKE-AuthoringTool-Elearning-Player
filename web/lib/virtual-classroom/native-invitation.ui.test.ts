// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
const fake = vi.hoisted(() => ({ media: vi.fn(), router: { push: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => fake.router }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/components/virtual-classroom/daily/DailyVideoDock", () => ({ DailyVideoDock: (props: unknown) => { fake.media(props); return null; } }));
vi.mock("@/components/virtual-classroom/ClassroomRoom", () => ({ ClassroomRoom: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/virtual-classroom/useClassroomRealtimeShadowPresence", () => ({ useClassroomRealtimeShadowPresence: () => ({
  runtimeSnapshot: { status: "active", uiMode: "meeting", activeActivity: { kind: null }, tools: {} }, runtimePatch: null, participants: [], recovery: "idle",
}) }));
import { VirtualClassroomNativeSessionView } from "@/components/virtual-classroom/VirtualClassroomNativeSessionView";
afterEach(() => { vi.clearAllMocks(); vi.unstubAllGlobals(); });

it.each([
  { role: "host" as const, classId: "", invitation: true },
  { role: "host" as const, classId: "class-a", invitation: false },
  { role: "member" as const, classId: "", invitation: false },
])("exposes the signed-in join code only for standalone $role / '$classId'", async ({ role, classId, invitation }) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ok: true })));
  const node = document.body.appendChild(document.createElement("div")), root = createRoot(node);
  try {
    await act(async () => root.render(createElement(VirtualClassroomNativeSessionView, {
      sessionId: "vcs_LOCAL1", joinCode: "LOCAL1", role, classId, userId: role, displayName: role,
    })));
    const props = fake.media.mock.lastCall?.[0] as { guestJoin?: { joinCode: string } };
    if (invitation) expect(props.guestJoin?.joinCode).toBe("LOCAL1");
    else expect(props.guestJoin).toBeUndefined();
  } finally { await act(async () => root.unmount()); node.remove(); }
});
