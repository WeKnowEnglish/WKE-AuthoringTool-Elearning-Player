// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({ save: vi.fn(), reward: vi.fn() }));
vi.mock("@/lib/actions/class-homework", () => ({ recordClozeOpenHomeworkCompletion: api.save }));
vi.mock("@/lib/primary-player/client", () => ({ acceptPrimaryRewardReceipt: api.reward }));
vi.mock("@/components/cloze-open/ClozeOpenPlayer", () => ({ ClozeOpenPlayer: () => null }));
import { HomeworkClozeOpenPlayer } from "@/components/primary/HomeworkClozeOpenPlayer";
import { createSampleClozeOpenDocument } from "@/lib/cloze-open";
import { homeworkAnswerDraftKey } from "./use-homework-answer-draft";

// Intentionally a normal, enabled regression test. Current preview fails this
// assertion; Pass B reports the product defect rather than changing its code.
it("does not replay a confirmed reward receipt when the learner clicks Try again", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const key = homeworkAnswerDraftKey("synthetic-learner", "synthetic-homework", "cloze_open");
  localStorage.setItem(key, JSON.stringify({ version: 1, answers: { gap: "synthetic answer" }, finished: true }));
  const receipt = { id: "synthetic-receipt", duplicate: false };
  api.save.mockResolvedValue({ ok: true, finishedAt: "2027-01-01T00:00:00Z", rewardReceipt: receipt });
  const node = document.body.appendChild(document.createElement("div")), root = createRoot(node);
  try {
    await act(async () => { root.render(createElement(HomeworkClozeOpenPlayer, { studentId: "synthetic-learner", homeworkId: "synthetic-homework", title: "Synthetic practice", document: createSampleClozeOpenDocument(), alreadyCompleted: false })); });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
    expect(node.textContent).toContain("Saved for your teacher.");
    expect(api.reward).toHaveBeenCalledExactlyOnceWith(receipt);
    const retry = [...node.querySelectorAll("button")].find(button => button.textContent === "Try again");
    expect(retry).toBeTruthy();
    await act(async () => { retry!.click(); });
    expect(api.save).toHaveBeenCalledTimes(1);
    expect(api.reward).toHaveBeenCalledTimes(1);
  } finally { await act(async () => root.unmount()); node.remove(); localStorage.removeItem(key); vi.unstubAllGlobals(); }
});
