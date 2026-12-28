// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import type { DailyCall } from "@daily-co/daily-js";
import { expect, it, vi } from "vitest";
import { useBetaDailyStudy } from "./use-beta-daily-study";

it("replays page ink to a late learner while rejecting learner permission commands", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const handlers = new Map<string, (event: unknown) => void>();
  const sendAppMessage = vi.fn();
  const call = {
    isDestroyed: () => false,
    participants: () => ({ learner: { session_id: "learner", user_id: "student", local: false } }),
    sendAppMessage,
    on(name: string, cb: (event: unknown) => void) { handlers.set(name, cb); return this; },
    off(name: string) { handlers.delete(name); return this; },
  } as unknown as DailyCall;
  let controller: ReturnType<typeof useBetaDailyStudy>;
  const onView = vi.fn();
  function Fixture() { controller = useBetaDailyStudy(call, true, "teacher", "learn", onView); return null; }
  const node = document.body.appendChild(document.createElement("div"));
  const root = createRoot(node);
  const key = "resource:deck:slide-1";
  const id = "10000000-0000-4000-8000-000000000001";
  const stroke = { id: "10000000-0000-4000-8000-000000000002", color: "navy" as const, points: [[100, 200], [500, 600]] as [number, number][] };
  try {
    await act(async () => root.render(createElement(Fixture)));
    await act(async () => {
      await controller.send({ action: "open_page", key, id });
      await controller.send({ action: "stroke", surface: "page", pageKey: key, surfaceId: id, stroke });
      await controller.send({ action: "student_pens", enabled: true });
    });
    sendAppMessage.mockClear();
    await act(async () => handlers.get("app-message")?.({ fromId: "learner", data: { topic: "wke-beta-study", type: "sync" } }));
    expect(sendAppMessage).toHaveBeenCalledWith({ topic: "wke-beta-study", type: "view", view: "learn" }, "learner");
    expect(sendAppMessage).toHaveBeenCalledWith({ topic: "wke-beta-study", type: "ink", command: { action: "open_page", key, id } }, "learner");
    expect(sendAppMessage).toHaveBeenCalledWith({ topic: "wke-beta-study", type: "ink", command: { action: "stroke", surface: "page", pageKey: key, surfaceId: id, stroke } }, "learner");
    sendAppMessage.mockClear();
    await act(async () => handlers.get("app-message")?.({ fromId: "learner", data: { topic: "wke-beta-study", type: "ink", command: { action: "student_pens", enabled: false } } }));
    expect(controller!.ink?.studentPens).toBe(true);
    expect(sendAppMessage).not.toHaveBeenCalled();
  } finally { await act(async () => root.unmount()); node.remove(); vi.unstubAllGlobals(); }
});
