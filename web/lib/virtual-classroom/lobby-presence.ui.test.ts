// @vitest-environment jsdom
import { act, createElement, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useLobbyPresence } from "@/components/virtual-classroom/useLobbyPresence";

let node: HTMLDivElement, root: Root;
const request = vi.fn();
function Probe({ sessionId }: { sessionId: string }) {
  const leave = useLobbyPresence(sessionId);
  return createElement("button", { onClick: leave }, "Leave");
}
const events = () => request.mock.calls.map(([url, init]) => [url, JSON.parse(init.body).event]);
beforeEach(() => {
  vi.useFakeTimers(); vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", request); request.mockReset().mockResolvedValue(Response.json({ ok: true }));
  node = document.body.appendChild(document.createElement("div")); root = createRoot(node);
});
afterEach(async () => { await act(async () => root.unmount()); node.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });

it("records leave for the old classroom when switching sessions without unmounting", async () => {
  await act(async () => root.render(createElement(Probe, { sessionId: "vcs_FIRST1" })));
  await act(async () => root.render(createElement(Probe, { sessionId: "vcs_SECOND" })));
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(events()).toContainEqual(["/api/virtual-classroom/vcs_FIRST1/attendance", "leave"]);
  expect(events()).toContainEqual(["/api/virtual-classroom/vcs_SECOND/attendance", "join"]);
});

it("does not record a false leave or duplicate join during Strict Mode effect replay", async () => {
  await act(async () => root.render(createElement(StrictMode, null, createElement(Probe, { sessionId: "vcs_FIRST1" }))));
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(events()).toEqual([["/api/virtual-classroom/vcs_FIRST1/attendance", "join"]]);
});

it("uses keepalive for an explicit exit so navigation can finish the attendance write", async () => {
  await act(async () => root.render(createElement(Probe, { sessionId: "vcs_FIRST1" })));
  await act(async () => root.render(null));
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(request).toHaveBeenLastCalledWith("/api/virtual-classroom/vcs_FIRST1/attendance", expect.objectContaining({ keepalive: true }));
});

it("starts the explicit leave before navigation without waiting for React cleanup", async () => {
  await act(async () => root.render(createElement(Probe, { sessionId: "vcs_FIRST1" })));
  await act(async () => node.querySelector<HTMLButtonElement>("button")!.click());
  expect(events()).toEqual([
    ["/api/virtual-classroom/vcs_FIRST1/attendance", "join"],
    ["/api/virtual-classroom/vcs_FIRST1/attendance", "leave"],
  ]);
  await act(async () => vi.advanceTimersByTimeAsync(30_000));
  expect(request).toHaveBeenCalledTimes(2);
  await act(async () => root.render(null));
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(request).toHaveBeenCalledTimes(2);
});
