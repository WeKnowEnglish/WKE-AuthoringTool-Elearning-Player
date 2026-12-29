// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { homeworkAnswerDraftKey, useHomeworkAnswerDraft } from "./use-homework-answer-draft";
let root: Root | null, container: HTMLDivElement;
let draft: ReturnType<typeof useHomeworkAnswerDraft>;
beforeEach(() => { localStorage.clear(); Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); container = document.createElement("div"); document.body.append(container); });
afterEach(async () => { if (root) await act(() => root!.unmount()); root = null; container.remove(); vi.restoreAllMocks(); });
async function mount(studentId = "fictional-a", homeworkId = "assignment-a", kind = "cloze_open", completed = false) {
  if (root) await act(() => root!.unmount());
  function Harness() { draft = useHomeworkAnswerDraft({ studentId, homeworkId, kind, completed }); return createElement("div", null, draft.notice); }
  root = createRoot(container); await act(() => root!.render(createElement(Harness)));
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
}
it("restores typed answers, including deliberate blanks, after remount", async () => {
  await mount(); await act(() => draft.setAnswers({ a: "learner answer", b: "" }));
  await mount(); expect(draft.answers).toEqual({ a: "learner answer", b: "" });
  await act(() => draft.setAnswers({ a: "", b: "" })); await mount(); expect(draft.answers.a).toBe("");
});
it("isolates learner, assignment and activity format", async () => {
  await mount(); await act(() => draft.setAnswers({ a: "private draft" }));
  await mount("fictional-b"); expect(draft.answers).toEqual({});
  await mount("fictional-a", "assignment-b"); expect(draft.answers).toEqual({});
  await mount("fictional-a", "assignment-a", "picture_writing"); expect(draft.answers).toEqual({});
  await mount(); expect(draft.answers.a).toBe("private draft");
});
it("retains the exact pending completion request until server confirmation", async () => {
  await mount(); await act(() => draft.setAnswers({ a: "completed answer" })); await act(() => draft.setFinished(true));
  await mount(); expect(draft.finished).toBe(true); expect(draft.answers.a).toBe("completed answer");
  await act(() => draft.confirmCompletion()); expect(localStorage.length).toBe(0);
  await act(() => draft.setAnswers({ a: "late edit" })); expect(localStorage.length).toBe(0);
});
it("ignores device data when the server already confirms completion", async () => {
  await mount(); await act(() => draft.setAnswers({ a: "old local answer" }));
  await mount("fictional-a", "assignment-a", "cloze_open", true); expect(draft.answers).toEqual({});
});
it("does not resurrect malformed answers or a damaged completion flag", async () => {
  localStorage.setItem(homeworkAnswerDraftKey("fictional-a", "assignment-a", "cloze_open"), JSON.stringify({ version: 1, answers: { a: 99, b: "real text" }, finished: "yes" }));
  await mount(); expect(draft.answers).toEqual({ b: "real text" }); expect(draft.finished).toBe(false);
});
it("keeps current input and warns if device storage is blocked", async () => {
  await mount(); vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw Error("quota"); });
  await act(() => draft.setAnswers({ a: "still on screen" })); expect(draft.answers.a).toBe("still on screen");
  expect(container.textContent).toContain("cannot keep your answers"); expect(localStorage.length).toBe(0);
});

it("keeps completed Studio practice usable without writing another draft", async () => {
  await mount("fictional-a", "assignment-a", "studio:fill_blanks", true);
  await act(() => draft.setAnswers({ cursor: "1", screen: "practice only" }));
  await act(() => draft.setFinished(true));
  expect(draft.finished).toBe(true); expect(draft.answers.cursor).toBe("1"); expect(localStorage.length).toBe(0);
});
