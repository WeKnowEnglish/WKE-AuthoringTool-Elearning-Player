// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import pack from "@/content/pilots/games-mc-quiz/bakery-quick-check.json";
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/components/teacher/beta/BetaQuizPreview", () => ({ BetaQuizPreview: ({ pack }: { pack: { activity_name: string } }) => createElement("p", null, `Rendered: ${pack.activity_name}`) }));
import { BetaActivityPreview } from "@/components/teacher/beta/BetaActivityPreview";
let root: Root;let container: HTMLDivElement;
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
async function render(id: string, close = vi.fn()) { if (!root) { container = document.createElement("div");document.body.append(container);root = createRoot(container); } await act(async () => {root.render(createElement(BetaActivityPreview, { activityId: id, onClose: close }));}); }
afterEach(async () => { if (root) await act(async () => root.unmount()); root = undefined as never;container?.remove();vi.unstubAllGlobals(); });
describe("contextual saved activity preview", () => {
 it("loads through the cookie-authenticated read endpoint and returns without saving", async () => {
  const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true, format: "multiple_choice", pack }) });vi.stubGlobal("fetch", request);const close = vi.fn();await render("my-private-id", close);
  expect(request).toHaveBeenCalledOnce();expect(request.mock.calls[0][0]).toBe("/api/studio/activities/my-private-id");expect(request.mock.calls[0][1].credentials).toBe("same-origin");expect(container.textContent).toContain("Rendered:");expect(container.textContent).not.toContain("Import Studio");await act(async () => container.querySelector("button")!.click());expect(close).toHaveBeenCalledOnce();
 });
 it("does not show an earlier activity when a delayed request completes", async () => {
  let finish: (value: unknown) => void = () => {};const first = new Promise(r => {finish = r;});
  vi.stubGlobal("fetch", vi.fn().mockReturnValueOnce(first).mockResolvedValueOnce({ok:true,json:async()=>({ok:true,format:"multiple_choice",pack:{...pack,activity_name:"Latest activity"}})}));await render("old");await render("new");await act(async()=>finish({ok:true,json:async()=>({ok:true,format:"multiple_choice",pack:{...pack,activity_name:"Wrong old activity"}})}));expect(container.textContent).toContain("Latest activity");expect(container.textContent).not.toContain("Wrong old activity");
 });
 it("shows a recoverable error instead of a sample pack when access fails", async () => {
  const fetch = vi.fn().mockResolvedValue({ok:false,json:async()=>({ok:false})});vi.stubGlobal("fetch",fetch);await render("denied");expect(container.querySelector('[role="alert"]')).not.toBeNull();expect(container.textContent).not.toContain("Rendered:");const retry=[...container.querySelectorAll('button')].find(b=>b.textContent==='Retry preview')!;await act(async()=>retry.click());expect(fetch).toHaveBeenCalledTimes(2);
 });
});
