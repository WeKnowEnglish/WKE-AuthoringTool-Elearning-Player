// @vitest-environment jsdom
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({ save: vi.fn(), reward: vi.fn() }));
vi.mock("@/lib/actions/class-homework", () => ({
  recordClozeOpenHomeworkCompletion: (input: unknown) => api.save("cloze_open", input),
  recordClozeChoiceHomeworkCompletion: (input: unknown) => api.save("cloze_choice", input),
  recordDefinitionMatchHomeworkCompletion: (input: unknown) => api.save("definition_match", input),
  recordPictureClozeHomeworkCompletion: (input: unknown) => api.save("picture_cloze", input),
  recordPictureStoryHomeworkCompletion: (input: unknown) => api.save("picture_story", input),
  recordPictureWritingHomeworkCompletion: (input: unknown) => api.save("picture_writing", input),
  recordQuestionWritingHomeworkCompletion: (input: unknown) => api.save("question_writing", input),
  recordReadAndAnswerHomeworkCompletion: (input: unknown) => api.save("read_and_answer", input),
  recordSentenceColumnsHomeworkCompletion: (input: unknown) => api.save("sentence_columns", input),
  recordVerbTableHomeworkCompletion: (input: unknown) => api.save("verb_table", input),
  recordWordAnnotationHomeworkCompletion: (input: unknown) => api.save("word_annotation", input),
  recordStudioActivityHomeworkCompletion: (input: unknown) => api.save("studio:multiple_choice", input),
}));
vi.mock("@/lib/primary-player/client", () => ({ acceptPrimaryRewardReceipt: api.reward }));
// Exercise renderers are outside this completion-transport test. Real parsers,
// wrapper state, local recovery and the learner's completion panel stay enabled.
vi.mock("@/components/cloze-open/ClozeOpenPlayer", () => ({ ClozeOpenPlayer: () => null }));
vi.mock("@/components/cloze-choice/ClozeChoicePlayer", () => ({ ClozeChoicePlayer: () => null }));
vi.mock("@/components/definition-match/DefinitionMatchPlayer", () => ({ DefinitionMatchPlayer: () => null }));
vi.mock("@/components/picture-cloze/PictureClozePlayer", () => ({ PictureClozePlayer: () => null }));
vi.mock("@/components/picture-story/PictureStoryPlayer", () => ({ PictureStoryPlayer: () => null }));
vi.mock("@/components/picture-writing/PictureWritingPlayer", () => ({ PictureWritingPlayer: () => null }));
vi.mock("@/components/question-writing/QuestionWritingPlayer", () => ({ QuestionWritingPlayer: () => null }));
vi.mock("@/components/read-and-answer/ReadAndAnswerPlayer", () => ({ ReadAndAnswerPlayer: () => null }));
vi.mock("@/components/sentence-columns/SentenceColumnsPlayer", () => ({ SentenceColumnsPlayer: () => null }));
vi.mock("@/components/verb-table/VerbTablePlayer", () => ({ VerbTablePlayer: () => null }));
vi.mock("@/components/word-annotation/WordAnnotationPlayer", () => ({ WordAnnotationPlayer: () => null }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
const router = { refresh: vi.fn(), replace: vi.fn(), push: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
import { HomeworkClozeOpenPlayer } from "@/components/primary/HomeworkClozeOpenPlayer";
import { HomeworkClozeChoicePlayer } from "@/components/primary/HomeworkClozeChoicePlayer";
import { HomeworkDefinitionMatchPlayer } from "@/components/primary/HomeworkDefinitionMatchPlayer";
import { HomeworkPictureClozePlayer } from "@/components/primary/HomeworkPictureClozePlayer";
import { HomeworkPictureStoryPlayer } from "@/components/primary/HomeworkPictureStoryPlayer";
import { HomeworkPictureWritingPlayer } from "@/components/primary/HomeworkPictureWritingPlayer";
import { HomeworkQuestionWritingPlayer } from "@/components/primary/HomeworkQuestionWritingPlayer";
import { HomeworkReadAndAnswerPlayer } from "@/components/primary/HomeworkReadAndAnswerPlayer";
import { HomeworkSentenceColumnsPlayer } from "@/components/primary/HomeworkSentenceColumnsPlayer";
import { HomeworkVerbTablePlayer } from "@/components/primary/HomeworkVerbTablePlayer";
import { HomeworkWordAnnotationPlayer } from "@/components/primary/HomeworkWordAnnotationPlayer";
import { HomeworkStudioActivityPlayer } from "@/components/primary/HomeworkStudioActivityPlayer";
import { createSampleClozeOpenDocument } from "@/lib/cloze-open/sample";
import { createSampleClozeChoiceDocument } from "@/lib/cloze-choice/sample";
import { createSampleDefinitionMatchDocument } from "@/lib/definition-match/sample";
import { createSamplePictureClozeDocument } from "@/lib/picture-cloze/sample";
import { createSamplePictureStoryDocument } from "@/lib/picture-story/sample";
import { createSamplePictureWritingDocument } from "@/lib/picture-writing/sample";
import { createSampleQuestionWritingDocument } from "@/lib/question-writing/sample";
import { createSampleReadAndAnswerDocument } from "@/lib/read-and-answer/sample";
import { createSampleSentenceColumnsDocument } from "@/lib/sentence-columns/sample";
import { createSampleVerbTableDocument } from "@/lib/verb-table/sample";
import { createSampleWordAnnotationDocument } from "@/lib/word-annotation/sample";
import quiz from "@/content/pilots/games-mc-quiz/bakery-quick-check.json";
import { homeworkAnswerDraftKey } from "./use-homework-answer-draft";

const props = (homeworkId: string, alreadyCompleted = false, studentId = "synthetic-learner") => ({ homeworkId, studentId, alreadyCompleted, title: "Synthetic homework" });
const rows: { kind: string; render: (id: string, completed?: boolean, student?: string) => ReactElement }[] = [
  { kind: "cloze_open", render: (...args) => createElement(HomeworkClozeOpenPlayer, { ...props(...args), document: { ...createSampleClozeOpenDocument() } }) },
  { kind: "cloze_choice", render: (...args) => createElement(HomeworkClozeChoicePlayer, { ...props(...args), document: { ...createSampleClozeChoiceDocument() } }) },
  { kind: "definition_match", render: (...args) => createElement(HomeworkDefinitionMatchPlayer, { ...props(...args), document: { ...createSampleDefinitionMatchDocument() } }) },
  { kind: "picture_cloze", render: (...args) => createElement(HomeworkPictureClozePlayer, { ...props(...args), document: { ...createSamplePictureClozeDocument() } }) },
  { kind: "picture_story", render: (...args) => createElement(HomeworkPictureStoryPlayer, { ...props(...args), document: { ...createSamplePictureStoryDocument() } }) },
  { kind: "picture_writing", render: (...args) => createElement(HomeworkPictureWritingPlayer, { ...props(...args), document: { ...createSamplePictureWritingDocument() } }) },
  { kind: "question_writing", render: (...args) => createElement(HomeworkQuestionWritingPlayer, { ...props(...args), document: { ...createSampleQuestionWritingDocument() } }) },
  { kind: "read_and_answer", render: (...args) => createElement(HomeworkReadAndAnswerPlayer, { ...props(...args), document: { ...createSampleReadAndAnswerDocument() } }) },
  { kind: "sentence_columns", render: (...args) => createElement(HomeworkSentenceColumnsPlayer, { ...props(...args), document: { ...createSampleSentenceColumnsDocument() } }) },
  { kind: "verb_table", render: (...args) => createElement(HomeworkVerbTablePlayer, { ...props(...args), document: { ...createSampleVerbTableDocument() } }) },
  { kind: "word_annotation", render: (...args) => createElement(HomeworkWordAnnotationPlayer, { ...props(...args), document: { ...createSampleWordAnnotationDocument() } }) },
  { kind: "studio:multiple_choice", render: (...args) => createElement(HomeworkStudioActivityPlayer, { ...props(...args), activityId: "synthetic-activity", format: "multiple_choice", pack: quiz }) },
];
let root: Root | null = null, node: HTMLDivElement;
const receipt = (id = "synthetic-receipt", duplicate = false) => ({ ok: true, finishedAt: "2027-01-02T00:00:00Z", rewardReceipt: { id, duplicate } });
beforeEach(() => { vi.resetAllMocks(); localStorage.clear(); vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); node = document.body.appendChild(document.createElement("div")); });
afterEach(async () => { if (root) await act(() => root!.unmount()); root = null; node.remove(); vi.unstubAllGlobals(); });
function seed(kind: string, id = "synthetic-a", student = "synthetic-learner") {
  const key = homeworkAnswerDraftKey(student, id, kind);
  localStorage.setItem(key, JSON.stringify({ version: 1, finished: true, answers: { answer: "synthetic answer" } }));
  return key;
}
async function render(row: typeof rows[number], id = "synthetic-a", completed = false, student = "synthetic-learner") {
  root ??= createRoot(node);
  await act(async () => { root!.render(row.render(id, completed, student)); });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
}
async function retry() {
  const button = [...node.querySelectorAll("button")].find(item => ["Try again", "Stay here"].includes(item.textContent ?? ""));
  expect(button).toBeTruthy(); await act(async () => { button!.click(); });
}
for (const row of rows) describe(`${row.kind} completion wrapper`, () => {
  it("accepts the first confirmed receipt once and never replays it on repeated retry", async () => {
    const key = seed(row.kind); api.save.mockResolvedValue(receipt());
    await render(row); expect(node.textContent).toContain("Saved for your teacher.");
    expect(api.save).toHaveBeenCalledExactlyOnceWith(row.kind, { homeworkId: "synthetic-a" });
    await retry(); await retry();
    expect(api.save).toHaveBeenCalledTimes(1); expect(api.reward).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(key)).toBeNull();
  });
  it("shares an in-flight request across double retry without losing pending answers", async () => {
    const key = seed(row.kind); let resolve!: (result: ReturnType<typeof receipt>) => void;
    api.save.mockReturnValue(new Promise(done => { resolve = done; }));
    await render(row); await retry(); await retry();
    expect(api.save).toHaveBeenCalledTimes(1); expect(localStorage.getItem(key)).toContain("synthetic answer");
    await act(async () => { resolve(receipt()); });
    expect(api.reward).toHaveBeenCalledTimes(1); expect(localStorage.getItem(key)).toBeNull();
  });
  it("retains a lost response for explicit retry and accepts the server's duplicate receipt", async () => {
    const key = seed(row.kind); api.save.mockRejectedValueOnce(Error("Synthetic lost response")).mockResolvedValueOnce(receipt("same-server-event", true));
    await render(row); expect(node.textContent).toContain("couldn't confirm completion");
    expect(localStorage.getItem(key)).toContain("synthetic answer"); expect(api.reward).not.toHaveBeenCalled();
    await retry(); expect(api.save).toHaveBeenCalledTimes(2);
    expect(api.reward).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ duplicate: true }));
    expect(localStorage.getItem(key)).toBeNull();
  });
  it("ignores a response after leaving and recovers the pending attempt on reload", async () => {
    const key = seed(row.kind); let resolve!: (result: ReturnType<typeof receipt>) => void;
    api.save.mockReturnValueOnce(new Promise(done => { resolve = done; })).mockResolvedValueOnce(receipt("server-event", true));
    await render(row); await act(async () => { root!.unmount(); }); root = null;
    await act(async () => { resolve(receipt()); });
    expect(api.reward).not.toHaveBeenCalled(); expect(localStorage.getItem(key)).not.toBeNull();
    await render(row); expect(api.save).toHaveBeenCalledTimes(2); expect(api.reward).toHaveBeenCalledTimes(1);
  });
  it("isolates a new assignment in the same mounted route from the old pending response", async () => {
    const oldKey = seed(row.kind), newKey = seed(row.kind, "synthetic-b");
    let resolveOld!: (result: ReturnType<typeof receipt>) => void, resolveNew!: (result: ReturnType<typeof receipt>) => void;
    api.save.mockReturnValueOnce(new Promise(done => { resolveOld = done; })).mockReturnValueOnce(new Promise(done => { resolveNew = done; }));
    await render(row); await render(row, "synthetic-b");
    expect(api.save).toHaveBeenNthCalledWith(2, row.kind, { homeworkId: "synthetic-b" });
    await act(async () => { resolveOld(receipt("old-event")); });
    expect(api.reward).not.toHaveBeenCalled(); expect(localStorage.getItem(oldKey)).not.toBeNull(); expect(localStorage.getItem(newKey)).not.toBeNull();
    await act(async () => { resolveNew(receipt("new-event")); });
    expect(api.reward).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "new-event" }));
    expect(localStorage.getItem(newKey)).toBeNull();
  });
  it("allows a distinct next assignment after the previous one was confirmed", async () => {
    seed(row.kind); api.save.mockResolvedValueOnce(receipt("event-a")).mockResolvedValueOnce(receipt("event-b"));
    await render(row); seed(row.kind, "synthetic-b"); await render(row, "synthetic-b");
    expect(api.save).toHaveBeenCalledTimes(2); expect(api.reward).toHaveBeenCalledTimes(2);
    expect(api.reward).toHaveBeenNthCalledWith(2, expect.objectContaining({ id: "event-b" }));
  });
  it("does not transfer an old learner's in-flight completion to a different account", async () => {
    seed(row.kind); seed(row.kind, "synthetic-a", "synthetic-other");
    let resolve!: (result: ReturnType<typeof receipt>) => void;
    api.save.mockReturnValueOnce(new Promise(done => { resolve = done; })).mockResolvedValueOnce(receipt("other-event"));
    await render(row); await render(row, "synthetic-a", false, "synthetic-other");
    expect(api.save).toHaveBeenCalledTimes(2); expect(api.reward).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "other-event" }));
    await act(async () => { resolve(receipt("old-account-event")); }); expect(api.reward).toHaveBeenCalledTimes(1);
  });
});
