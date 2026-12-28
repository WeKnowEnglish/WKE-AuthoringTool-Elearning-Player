// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useTemplateAnswerDraft } from "./use-template-answer-draft";
import { unsavedTemplateDeviceParts } from "./template-progress";
import type { HomeworkTemplatePartSnapshot } from "./homework-template-submission";

let root: Root | null, container: HTMLDivElement;
let draft: ReturnType<typeof useTemplateAnswerDraft>;
beforeEach(() => {
  localStorage.clear();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  container = document.createElement("div"); document.body.append(container);
});
afterEach(async () => { if (root) await act(() => root!.unmount()); root = null; container.remove(); vi.restoreAllMocks(); });
async function mount(partIds: string[], initialParts: Record<string, HomeworkTemplatePartSnapshot> = {}, studentId = "learner", homeworkId = "assignment", readOnly = false) {
  if (root) await act(() => root!.unmount());
  function Harness() { draft = useTemplateAnswerDraft({ studentId, homeworkId, partIds, initialParts, readOnly }); return createElement("div", null, draft.notice); }
  root = createRoot(container);
  await act(async () => { root!.render(createElement(Harness)); });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
}
it("retains independently mounted part backups and exact unsaved answers", async () => {
  await mount(["first"]); await act(() => draft.change("first", { q: "first edit" }));
  await mount(["second"]); await act(() => draft.change("second", { q: "second edit" }));
  await act(() => draft.acknowledge("second", { q: "second edit" }));
  await mount(["first"]); expect(draft.responses.first?.answers.q).toBe("first edit");
  const parts = [{ id: "first", label: "First" }, { id: "second", label: "Second" }];
  expect(unsavedTemplateDeviceParts("learner", "assignment", parts, { second: { answers: { q: "second edit" }, correct: 1, total: 1 } }, "secondary").map(part => part.id)).toEqual(["first"]);
});
it("isolates account, assignment and part identities", async () => {
  await mount(["first"]); await act(() => draft.change("first", { q: "private edit" }));
  await mount(["first"], {}, "other learner"); expect(draft.responses.first?.answers).toEqual({});
  await mount(["first"], {}, "learner", "other assignment"); expect(draft.responses.first?.answers).toEqual({});
  await mount(["first"]); expect(draft.responses.first?.answers.q).toBe("private edit");
});
it("keeps a deliberate blank relative to the server baseline", async () => {
  const initial = { first: { answers: { q: "old response" }, correct: 1, total: 1 } };
  await mount(["first"], initial); await act(() => draft.change("first", { q: "" }));
  await mount(["first"], initial); expect(draft.responses.first?.answers.q ?? "").toBe("");
  expect(unsavedTemplateDeviceParts("learner", "assignment", [{ id: "first", label: "First" }], initial, "secondary")).toHaveLength(1);
});
it("requires an explicit choice when server and device both changed", async () => {
  await mount(["first"], { first: { answers: { q: "base" }, correct: 1, total: 1 } });
  await act(() => draft.change("first", { q: "local" }));
  await mount(["first"], { first: { answers: { q: "remote" }, correct: 1, total: 1 } });
  expect(draft.blocked).toBe(true); expect(draft.responses.first?.answers.q).toBe("remote");
  const keep = [...container.querySelectorAll("button")].find(button => button.textContent === "Keep this device's answers")!;
  await act(() => keep.click()); expect(draft.blocked).toBe(false); expect(draft.responses.first?.answers.q).toBe("local");
});
it("acknowledges only captured saved answers and retains newer in-flight edits", async () => {
  await mount(["first"]); await act(() => draft.change("first", { q: "sent" }));
  await act(() => draft.change("first", { q: "newer edit" }));
  await act(() => draft.acknowledge("first", { q: "sent" }));
  await mount(["first"], { first: { answers: { q: "sent" }, correct: 1, total: 1 } });
  expect(draft.responses.first?.answers.q).toBe("newer edit");
});
it("warns when storage is unavailable and freezes confirmed submitted attempts", async () => {
  await mount(["first"]);
  const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw Error("quota"); });
  await act(() => draft.change("first", { q: "still on screen" }));
  expect(draft.device).toBe("unavailable"); expect(container.textContent).toContain("cannot keep a backup");
  blocked.mockRestore();
  await act(() => draft.change("first", { q: "ready" }));
  await act(() => draft.close());
  await act(() => draft.change("first", { q: "late edit" }));
  await act(() => draft.acknowledge("first", { q: "late receipt" }));
  await mount(["first"], { first: { answers: { q: "submitted answer" }, correct: 1, total: 1 } }, "learner", "assignment", true);
  expect(draft.responses.first?.answers.q).toBe("submitted answer");
  expect(localStorage.length).toBe(0);
});
