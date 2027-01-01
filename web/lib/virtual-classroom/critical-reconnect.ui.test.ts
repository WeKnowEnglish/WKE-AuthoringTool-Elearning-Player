// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ClassroomRuntimeSnapshot } from "@/lib/classroom-realtime/types";
const transport = vi.hoisted(() => ({ fetch: vi.fn(), remove: vi.fn(), track: vi.fn(), status: null as null | ((status: string) => void), handlers: new Map<string, (event: unknown) => void>() }));
vi.mock("@/lib/app-diagnostics/client", () => ({ diagnosticFetch: transport.fetch, recordAppDiagnostic: vi.fn() }));
vi.mock("@/lib/classroom-realtime/shadow-mode", () => ({ classroomRealtimeShadowModeEnabled: () => false }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({
  channel: () => ({
    on(_kind: string, filter: { event: string }, callback: (event: unknown) => void) { transport.handlers.set(filter.event, callback); return this; },
    subscribe(callback: (status: string) => void) { transport.status = callback; return this; },
    track: transport.track, presenceState: () => ({}),
  }), removeChannel: transport.remove,
}) }));
import { useClassroomRealtimeShadowPresence } from "@/components/virtual-classroom/useClassroomRealtimeShadowPresence";

const initial = { sessionId: "vcs_TST001", stateVersion: 5, status: "active", announcement: "Synthetic initial instruction" } as ClassroomRuntimeSnapshot;
const next = (version: number) => Response.json({ snapshot: { ...initial, stateVersion: version, announcement: `Synthetic instruction ${version}` } });
let node: HTMLDivElement, root: Root | null = null;
const read = () => JSON.parse(node.textContent ?? "{}");
function Probe() {
  return createElement("pre", null, JSON.stringify(useClassroomRealtimeShadowPresence({ sessionId: initial.sessionId, classId: "", userId: "synthetic-learner", displayName: "Synthetic learner", role: "member", initialSnapshot: initial, nativeShell: true })));
}
beforeEach(() => {
  vi.resetAllMocks(); transport.handlers.clear(); transport.status = null;
  vi.useFakeTimers(); vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  node = document.body.appendChild(document.createElement("div"));
});
afterEach(async () => { if (root) await act(() => root!.unmount()); root = null; node.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });
async function mount() { root = createRoot(node); await act(async () => { root!.render(createElement(Probe)); }); }
async function online() { await act(async () => { window.dispatchEvent(new Event("offline")); window.dispatchEvent(new Event("online")); }); }
async function patch(version: number, sessionId = initial.sessionId) {
  await act(async () => { transport.handlers.get("runtime:patch")?.({ payload: { type: "runtime:patch", sessionId, stateVersion: version, patch: { announcement: `Synthetic patch ${version}` } } }); });
}

it("preserves visible work through a transient reconnect failure, then retries and rebases", async () => {
  transport.fetch.mockResolvedValueOnce(Response.json({ error: "Synthetic outage" }, { status: 503 })).mockResolvedValueOnce(next(7));
  await mount(); await patch(6); await online();
  expect(read()).toMatchObject({ recovery: "failed", runtimeSnapshot: { stateVersion: 5 }, runtimePatch: { announcement: "Synthetic patch 6" } });
  expect(transport.remove).not.toHaveBeenCalled();
  await act(async () => { await vi.advanceTimersByTimeAsync(1_200); });
  expect(read()).toMatchObject({ recovery: "recovered", snapshot: "loaded", snapshotVersion: 7, runtimePatch: null, runtimeSnapshot: { announcement: "Synthetic instruction 7" } });
  expect(transport.fetch).toHaveBeenCalledTimes(2);
  expect(transport.fetch).toHaveBeenCalledWith("/api/virtual-classroom/vcs_TST001/runtime", expect.objectContaining({ cache: "no-store", signal: expect.any(AbortSignal) }), expect.any(Object));
});

it("does not roll back a newer broadcast when an older recovery response arrives", async () => {
  let finish!: (response: Response) => void;
  transport.fetch.mockReturnValueOnce(new Promise(resolve => { finish = resolve; })).mockResolvedValueOnce(next(9));
  await mount(); await online(); await patch(8);
  await act(async () => { finish(next(6)); });
  expect(read().runtimePatch).toEqual({ announcement: "Synthetic patch 8" });
  expect(read().runtimeSnapshot.stateVersion).toBe(5);
  await act(async () => { await vi.advanceTimersByTimeAsync(1_200); });
  expect(read()).toMatchObject({ snapshotVersion: 9, runtimePatch: null, recovery: "recovered" });
});

it("ignores duplicate, older and other-room patches while accepting the next version", async () => {
  await mount(); await patch(6); await patch(99, "different-synthetic-room");
  expect(read().runtimePatch).toEqual({ announcement: "Synthetic patch 6" });
  await patch(5);
  expect(read().runtimePatch).toEqual({ announcement: "Synthetic patch 6" });
  await act(async () => { transport.handlers.get("runtime:patch")?.({ payload: { type: "runtime:patch", sessionId: initial.sessionId, stateVersion: 6, patch: { announcement: "Synthetic duplicate must be ignored" } } }); });
  expect(read().runtimePatch).toEqual({ announcement: "Synthetic patch 6" });
  await patch(7); expect(read().runtimePatch).toEqual({ announcement: "Synthetic patch 7" });
});

it.each([401, 403, 410])("erases private state after server %s and refuses late events or retries", async status => {
  transport.fetch.mockResolvedValue(Response.json({ error: "Synthetic denied" }, { status }));
  await mount(); await patch(6); await online();
  expect(read()).toMatchObject({ terminal: status === 410 ? "ended" : "denied", runtimeSnapshot: null, runtimePatch: null, participants: [] });
  expect(transport.remove).toHaveBeenCalledTimes(1);
  await patch(999); await online();
  await act(async () => { await vi.advanceTimersByTimeAsync(20_000); });
  expect(read().runtimePatch).toBeNull(); expect(transport.fetch).toHaveBeenCalledTimes(1);
});

it("coalesces repeated online events and aborts pending recovery when the learner leaves", async () => {
  let finish!: (response: Response) => void;
  transport.fetch.mockReturnValue(new Promise(resolve => { finish = resolve; }));
  await mount(); await online(); await online();
  expect(transport.fetch).toHaveBeenCalledTimes(1);
  const signal = transport.fetch.mock.calls[0][1].signal as AbortSignal;
  await act(async () => { root!.unmount(); }); root = null;
  expect(signal.aborted).toBe(true); expect(transport.remove).toHaveBeenCalledTimes(1);
  await act(async () => { finish(next(8)); await vi.advanceTimersByTimeAsync(20_000); });
  expect(transport.fetch).toHaveBeenCalledTimes(1); expect(node.textContent).toBe("");
});

it("recovers after a channel error only after a fresh authoritative snapshot", async () => {
  transport.fetch.mockResolvedValue(next(7));
  await mount();
  await act(async () => { transport.status?.("CHANNEL_ERROR"); });
  expect(read()).toMatchObject({ channel: "failed", recovery: "failed" });
  await act(async () => { transport.status?.("SUBSCRIBED"); });
  expect(read()).toMatchObject({ channel: "connected", recovery: "recovered", snapshotVersion: 7 });
  expect(transport.track).toHaveBeenCalledWith(expect.objectContaining({ userId: "synthetic-learner", role: "student" }));
});
