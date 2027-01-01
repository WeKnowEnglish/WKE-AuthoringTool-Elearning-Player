// @vitest-environment jsdom
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({ save: vi.fn(), reward: vi.fn() }));
vi.mock("@/lib/actions/class-homework", () => ({ recordPackQuizHomeworkCompletion: api.save, recordPackFlashcardsHomeworkCompletion: api.save, recordStudioActivityHomeworkCompletion: api.save }));
vi.mock("@/lib/primary-player/client", () => ({ acceptPrimaryRewardReceipt: api.reward }));
vi.mock("@/lib/audio/use-audio-muted", () => ({ useAudioMuted: () => ({ muted: true }) }));
vi.mock("@/components/pack-quiz/PackQuizQuestionPlayer", () => ({ PackQuizQuestionPlayer: ({ onNext }: { onNext: () => void }) => createElement("button", { onClick: onNext }, "Finish") }));
vi.mock("next/dynamic", () => ({ default: () => ({ onPreviewComplete }: { onPreviewComplete: () => void }) => createElement("button", { onClick: onPreviewComplete }, "Finish") }));
import { HomeworkPackQuizPlayer } from "@/components/primary/HomeworkPackQuizPlayer";
import { HomeworkFlashcardsPlayer } from "@/components/primary/HomeworkFlashcardsPlayer";
import { trueFalsePayloadSchema } from "@/lib/lesson-schemas";
import { PracticeTrackPlayer } from "@/components/practice/PracticeTrackPlayer";
import { buildHobbiesDay1BuiltinTrackPack } from "@/lib/learning-tracks/build-hobbies-day-1-builtin";
const quiz = { id: "synthetic-question", wordId: "synthetic-word", format: "true_false" as const, payload: trueFalsePayloadSchema.parse({ type: "interaction", subtype: "true_false", statement: "Synthetic statement", correct: true }) };
const card = { id: "synthetic-card", wordId: "synthetic-word", faces: { word: "Synthetic word", definition: "Synthetic definition" }, frontFaces: ["word" as const], backFaces: ["definition" as const] };
const rows: { name: string; again: string; render: (id: string) => ReactElement }[] = [
  { name: "pack quiz", again: "Try again", render: id => createElement(HomeworkPackQuizPlayer, { homeworkId: id, title: "Synthetic quiz", questions: [quiz], alreadyCompleted: false }) },
  { name: "flashcards", again: "Study again", render: id => createElement(HomeworkFlashcardsPlayer, { homeworkId: id, title: "Synthetic cards", cards: [card], alreadyCompleted: false }) },
  { name: "assigned practice track", again: "Try again", render: id => createElement(PracticeTrackPlayer, { homeworkId: id, title: "Synthetic track", pack: buildHobbiesDay1BuiltinTrackPack(), alreadyCompleted: false }) },
];
let root: Root | null, node: HTMLDivElement;
const confirmed = (id: string) => ({ ok: true, finishedAt: "2027-01-02T00:00:00Z", rewardReceipt: { id, duplicate: false } });
beforeEach(() => { vi.resetAllMocks(); vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); root = null; node = document.body.appendChild(document.createElement("div")); });
afterEach(async () => { if (root) await act(() => root!.unmount()); node.remove(); vi.unstubAllGlobals(); });
async function render(row: typeof rows[number], id = "synthetic-a") { root ??= createRoot(node); await act(async () => { root!.render(row.render(id)); }); }
async function click(text: string) { const button = [...node.querySelectorAll("button")].find(item => item.textContent === text); expect(button).toBeTruthy(); await act(async () => { button!.click(); }); }
for (const row of rows) describe(row.name, () => {
  it("uses its existing recorded guard when practicing again after success", async () => {
    api.save.mockResolvedValue(confirmed("event-a"));
    await render(row); await click("Finish"); await click(row.again); await click("Finish");
    expect(api.save).toHaveBeenCalledTimes(1); expect(api.reward).toHaveBeenCalledTimes(1);
  });
  it("ignores a stale response after leaving the homework", async () => {
    let resolve!: (result: ReturnType<typeof confirmed>) => void;
    api.save.mockReturnValue(new Promise(done => { resolve = done; }));
    await render(row); await click("Finish"); await act(async () => { root!.unmount(); }); root = null;
    await act(async () => { resolve(confirmed("event-a")); }); expect(api.reward).not.toHaveBeenCalled();
  });
  it("starts a distinct successive assignment in the same mounted route", async () => {
    api.save.mockResolvedValueOnce(confirmed("event-a")).mockResolvedValueOnce(confirmed("event-b"));
    await render(row); await click("Finish"); await render(row, "synthetic-b"); await click("Finish");
    expect(api.save).toHaveBeenNthCalledWith(2, { homeworkId: "synthetic-b" }); expect(api.reward).toHaveBeenCalledTimes(2);
  });
  it("keeps a lost response retryable through its existing practice-again path", async () => {
    api.save.mockRejectedValueOnce(Error("Synthetic lost response")).mockResolvedValueOnce(confirmed("event-a"));
    await render(row); await click("Finish");
    expect(node.textContent).toContain("couldn't confirm completion"); expect(api.reward).not.toHaveBeenCalled();
    await click(row.again); await click("Finish");
    expect(api.save).toHaveBeenCalledTimes(2); expect(api.reward).toHaveBeenCalledTimes(1);
  });
  it("does not double-submit when practice is restarted while confirmation is pending", async () => {
    let resolve!: (result: ReturnType<typeof confirmed>) => void;
    api.save.mockReturnValue(new Promise(done => { resolve = done; }));
    await render(row); await click("Finish"); await click(row.again); await click("Finish");
    expect(api.save).toHaveBeenCalledTimes(1);
    await act(async () => { resolve(confirmed("event-a")); });
    expect(api.reward).toHaveBeenCalledTimes(1); expect(node.textContent).toContain("Saved for your teacher.");
  });
});
