// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ClassroomRuntimeSnapshot } from "@/lib/classroom-realtime/types";

const fake = vi.hoisted(() => ({
  fetch: vi.fn(), handlers: new Map<string, (event: unknown) => void>(),
  subscribe: null as null | ((status: string) => void),
}));
vi.mock("@/lib/app-diagnostics/client", () => ({ diagnosticFetch: fake.fetch, recordAppDiagnostic: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({
  channel: () => ({
    on(_kind: string, filter: { event: string }, handler: (event: unknown) => void) {
      fake.handlers.set(filter.event, handler); return this;
    },
    subscribe(handler: (status: string) => void) { fake.subscribe = handler; return this; },
    track: vi.fn(), presenceState: () => ({}),
  }), removeChannel: vi.fn(),
}) }));
import { useClassroomRealtimeShadowPresence } from "@/components/virtual-classroom/useClassroomRealtimeShadowPresence";

const snapshot = (version: number, announcement = "Original") => ({
  sessionId: "vcs_ORDER1", stateVersion: version, status: "active", announcement,
}) as ClassroomRuntimeSnapshot;
const initial = snapshot(5);
let root: Root, node: HTMLDivElement;
function Probe() {
  const value = useClassroomRealtimeShadowPresence({ sessionId: "vcs_ORDER1", classId: "class-a",
    userId: "learner", displayName: "Learner", role: "member", nativeShell: true, initialSnapshot: initial });
  return createElement("pre", null, JSON.stringify(value));
}
const health = () => JSON.parse(node.textContent || "{}");
const patch = (version: number, announcement: string) => fake.handlers.get("runtime:patch")?.({
  payload: { type: "runtime:patch", sessionId: "vcs_ORDER1", stateVersion: version, patch: { announcement } },
});
beforeEach(async () => {
  vi.useFakeTimers(); vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  fake.fetch.mockReset(); fake.handlers.clear(); fake.subscribe = null;
  node = document.body.appendChild(document.createElement("div")); root = createRoot(node);
  await act(async () => root.render(createElement(Probe)));
});
afterEach(async () => { await act(async () => root.unmount()); node.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });

it("rebases after initial subscription to catch commands made after page restore", async () => {
  fake.fetch.mockResolvedValue(Response.json({ snapshot: snapshot(6, "Teacher changed this before subscription") }));
  await act(async () => fake.subscribe?.("SUBSCRIBED"));
  expect(health().runtimeSnapshot.announcement).toBe("Teacher changed this before subscription");
});

it("does not erase a newer live patch with a snapshot already in flight", async () => {
  let resolve!: (response: Response) => void;
  fake.fetch.mockReturnValue(new Promise<Response>(done => { resolve = done; }));
  await act(async () => { window.dispatchEvent(new Event("offline")); window.dispatchEvent(new Event("online")); });
  await act(async () => patch(7, "Newest instruction"));
  await act(async () => resolve(Response.json({ snapshot: snapshot(6, "Older instruction") })));
  expect(health().runtimePatch?.announcement).toBe("Newest instruction");
  expect(health().runtimeSnapshot.stateVersion).toBe(5);
  expect(health().recovery).not.toBe("recovered");
  fake.fetch.mockResolvedValue(Response.json({ snapshot: snapshot(7, "Newest instruction") }));
  await act(async () => vi.advanceTimersByTimeAsync(1200));
  expect(health().runtimeSnapshot.stateVersion).toBe(7);
  expect(health().runtimePatch).toBeNull();
  expect(health().recovery).toBe("recovered");
});

it("does not roll back an accepted snapshot when two recovery reads finish out of order", async () => {
  let resolve!: (response: Response) => void;
  fake.fetch.mockReturnValueOnce(new Promise<Response>(done => { resolve = done; }));
  await act(async () => { patch(6, "First"); await vi.advanceTimersByTimeAsync(10000); });
  fake.fetch.mockResolvedValueOnce(Response.json({ snapshot: snapshot(8, "Latest") }));
  await act(async () => { window.dispatchEvent(new Event("offline")); window.dispatchEvent(new Event("online")); });
  await act(async () => resolve(Response.json({ snapshot: snapshot(6, "First") })));
  expect(health().runtimeSnapshot.stateVersion).toBe(8);
  expect(health().runtimeSnapshot.announcement).toBe("Latest");
});

it("retries a transient recovery failure while the channel remains subscribed", async () => {
  fake.fetch.mockResolvedValueOnce(Response.json({ error: "Service warming up" }, { status: 503 }));
  await act(async () => { window.dispatchEvent(new Event("offline")); window.dispatchEvent(new Event("online")); });
  expect(health().recovery).toBe("failed");
  fake.fetch.mockResolvedValueOnce(Response.json({ snapshot: snapshot(8, "Recovered without another network event") }));
  await act(async () => vi.advanceTimersByTimeAsync(1200));
  expect(health().runtimeSnapshot.stateVersion).toBe(8);
  expect(health().recovery).toBe("recovered");
});
