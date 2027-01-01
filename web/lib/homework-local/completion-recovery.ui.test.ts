// @vitest-environment jsdom
import { act, createElement, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ save: vi.fn(), reward: vi.fn() }));
vi.mock("@/lib/actions/class-homework", () => ({ recordClozeOpenHomeworkCompletion: api.save }));
vi.mock("@/lib/primary-player/client", () => ({ acceptPrimaryRewardReceipt: api.reward }));
// Only the exercise view is replaced. The homework wrapper, draft hook,
// completion panel and its retry button are the real learner workflow.
vi.mock("@/components/cloze-open/ClozeOpenPlayer", () => ({
  ClozeOpenPlayer: (props: { answers: Record<string, string>; onAnswersChange: (answers: Record<string, string>) => void; onMastered: () => void }) => createElement("div", null,
    createElement("pre", { "data-testid": "answers" }, JSON.stringify(props.answers)),
    createElement("button", { onClick: () => props.onAnswersChange({ gap: "synthetic answer", deliberatelyBlank: "" }) }, "Enter answers"),
    createElement("button", { onClick: props.onMastered }, "Finish exercise")),
}));
import { HomeworkClozeOpenPlayer } from "@/components/primary/HomeworkClozeOpenPlayer";
import { createSampleClozeOpenDocument } from "@/lib/cloze-open";
import { homeworkAnswerDraftKey } from "./use-homework-answer-draft";

let root: Root | null = null;
let node: HTMLDivElement;
const key = homeworkAnswerDraftKey("synthetic-learner", "synthetic-homework", "cloze_open");
const documentFixture = createSampleClozeOpenDocument();
const confirmed = { ok: true, finishedAt: "2027-01-01T00:00:00Z", rewardReceipt: { id: "synthetic-receipt" } };
beforeEach(() => {
  vi.resetAllMocks(); localStorage.clear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  node = document.body.appendChild(document.createElement("div"));
});
afterEach(async () => { if (root) await act(() => root!.unmount()); root = null; node.remove(); vi.unstubAllGlobals(); });
async function mount(completed = false, strict = false) {
  if (root) await act(() => root!.unmount());
  const view = createElement(HomeworkClozeOpenPlayer, { studentId: "synthetic-learner", homeworkId: "synthetic-homework", title: "Synthetic practice", document: documentFixture, alreadyCompleted: completed });
  root = createRoot(node);
  await act(async () => { root!.render(strict ? createElement(StrictMode, null, view) : view); });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
}
async function click(label: string) {
  const button = [...node.querySelectorAll("button")].find(item => item.textContent === label);
  expect(button, `Missing learner button: ${label}`).toBeTruthy();
  await act(async () => { button!.click(); });
}
const savedDraft = () => JSON.parse(localStorage.getItem(key) ?? "null");

it("keeps answers and pending submission through failure, reload and a successful retry", async () => {
  api.save.mockResolvedValueOnce({ ok: false, error: "Synthetic temporary failure" }).mockResolvedValueOnce(confirmed);
  await mount(); await click("Enter answers"); await click("Finish exercise");
  expect(node.textContent).toContain("Synthetic temporary failure");
  expect(node.textContent).not.toContain("Saved for your teacher.");
  expect(savedDraft()).toMatchObject({ finished: true, answers: { gap: "synthetic answer", deliberatelyBlank: "" } });
  await mount(); // A fresh browser mount replays the pending completion.
  expect(api.save).toHaveBeenCalledTimes(2);
  expect(api.save).toHaveBeenNthCalledWith(2, { homeworkId: "synthetic-homework" });
  expect(localStorage.getItem(key)).toBeNull();
  expect(node.textContent).toContain("Saved for your teacher.");
  expect(api.reward).toHaveBeenCalledExactlyOnceWith(confirmed.rewardReceipt);
});

it("does not claim a thrown/lost completion response is saved; explicit retry preserves the draft", async () => {
  api.save.mockRejectedValueOnce(new Error("Synthetic lost response")).mockResolvedValueOnce(confirmed);
  await mount(); await click("Enter answers"); await click("Finish exercise");
  expect(node.textContent).toContain("couldn't confirm completion");
  expect(savedDraft().answers.gap).toBe("synthetic answer");
  expect(api.reward).not.toHaveBeenCalled();
  await click("Try again");
  expect(api.save).toHaveBeenCalledTimes(2);
  expect(localStorage.getItem(key)).toBeNull();
  expect(node.textContent).toContain("Saved for your teacher.");
});

it("coalesces rapid retries while pending and clears only this learner's confirmed draft", async () => {
  let resolve!: (value: typeof confirmed) => void;
  api.save.mockReturnValue(new Promise(done => { resolve = done; }));
  localStorage.setItem("unrelated-synthetic-draft", "keep");
  await mount(false, true); await click("Enter answers"); await click("Finish exercise");
  await click("Try again"); await click("Try again");
  expect(api.save).toHaveBeenCalledTimes(1);
  expect(savedDraft().finished).toBe(true);
  expect(node.textContent).toContain("Saving for your teacher");
  await act(async () => { resolve(confirmed); });
  expect(api.reward).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem(key)).toBeNull();
  expect(localStorage.getItem("unrelated-synthetic-draft")).toBe("keep");
  await click("Try again");
  expect(api.save).toHaveBeenCalledTimes(1);
});

it("restores unfinished answers after reload without submitting them", async () => {
  await mount(); await click("Enter answers"); await mount();
  expect(node.querySelector('[data-testid="answers"]')?.textContent).toContain("synthetic answer");
  expect(savedDraft().answers.deliberatelyBlank).toBe("");
  expect(api.save).not.toHaveBeenCalled();
});

it("trusts an already confirmed server completion and does not replay an old device request", async () => {
  localStorage.setItem(key, JSON.stringify({ version: 1, finished: true, answers: { gap: "old synthetic input" } }));
  await mount(true); await click("Try again");
  expect(node.textContent).toContain("Saved for your teacher.");
  expect(api.save).not.toHaveBeenCalled(); expect(api.reward).not.toHaveBeenCalled();
});
