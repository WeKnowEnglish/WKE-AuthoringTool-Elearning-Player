import { expect, it } from "vitest";
import { createHomeworkCollectionPart, homeworkCollectionAttemptTotals, homeworkCollectionRequiredPartsComplete, scoreHomeworkCollectionAttempt, scoreHomeworkCollectionPart } from "./index";

function choice() {
  const part = createHomeworkCollectionPart("multiple_choice", "choice");
  if (part.kind !== "multiple_choice") throw Error("Expected multiple choice fixture");
  part.questions = [{ id: "question", prompt: "Synthetic question", options: [{ id: "right", text: "A" }, { id: "wrong", text: "B" }], correctOptionId: "right" }];
  return part;
}
it.each([
  { answer: "right", score: 1, answered: 1 },
  { answer: "wrong", score: 0, answered: 1 },
  { answer: "RIGHT", score: 0, answered: 1 },
  { answer: " right ", score: 1, answered: 1 },
  { answer: "", score: 0, answered: 0 },
  { answer: "   ", score: 0, answered: 0 },
  { answer: null, score: 0, answered: 0 },
  { answer: 1, score: 0, answered: 0 },
])("grades synthetic choice $answer as $score, with $answered responses", ({ answer, score, answered }) => {
  expect(scoreHomeworkCollectionPart(choice(), { correct: 999, maxScore: 999, answers: { question: answer, injected: "right" } }))
    .toMatchObject({ correct: score, maxScore: 1, answered, itemCount: 1 });
});

it("does not let client totals, unknown parts or answer ids inflate the teacher's score", () => {
  const content = scoreHomeworkCollectionAttempt({ version: 1, parts: [choice()] }, {
    choice: { correct: 999, maxScore: 999, answers: { question: "wrong", injected: "right" } },
    fabricated: { correct: 999, answers: { forged: "right" } },
  });
  expect(Object.keys(content.parts)).toEqual(["choice"]);
  expect(content.parts.choice.answers).toEqual({ question: "wrong" });
  expect(homeworkCollectionAttemptTotals(content)).toEqual({ autoScore: 0, autoMaxScore: 1, manualMaxScore: 0, answered: 1, itemCount: 1 });
});

it.each([{ text: "one two", complete: false }, { text: "one two three", complete: true }, { text: " one\n two\tthree four ", complete: true }])(
  "requires the exact minimum word boundary: $text", ({ text, complete }) => {
    const manual = createHomeworkCollectionPart("free_response", "manual");
    if (manual.kind !== "free_response") throw Error("Expected manual fixture");
    manual.prompts = [{ id: "writing", prompt: "Synthetic writing", minWords: 3, maxPoints: 5 }];
    const doc = { version: 1 as const, parts: [choice(), manual] };
    const content = scoreHomeworkCollectionAttempt(doc, { choice: { answers: { question: "right" } }, manual: { correct: 5, answers: { writing: text } } });
    expect(content.parts.manual.correct).toBeNull();
    expect(homeworkCollectionAttemptTotals(content)).toEqual({ autoScore: 1, autoMaxScore: 1, manualMaxScore: 5, answered: 2, itemCount: 2 });
    expect(homeworkCollectionRequiredPartsComplete(doc, content)).toBe(complete);
  },
);

it("allows an omitted optional part but never an omitted required answer", () => {
  const required = choice(), optional = { ...choice(), id: "optional", required: false };
  const doc = { version: 1 as const, parts: [required, optional] };
  expect(homeworkCollectionRequiredPartsComplete(doc, scoreHomeworkCollectionAttempt(doc, {}))).toBe(false);
  expect(homeworkCollectionRequiredPartsComplete(doc, scoreHomeworkCollectionAttempt(doc, { choice: { answers: { question: "wrong" } } }))).toBe(true);
});

it.each(["CAFÉ", "ＣＡＦÉ", "café!"])("normalizes an accepted text answer without awarding an unrelated answer: %s", answer => {
  const part = createHomeworkCollectionPart("letter_mixup", "word");
  if (part.kind !== "letter_mixup") throw Error("Expected word fixture");
  part.items = [{ id: "word", prompt: "Synthetic word", targetWord: "café", acceptedWords: ["coffee"] }];
  expect(scoreHomeworkCollectionPart(part, { word: answer }).correct).toBe(1);
  expect(scoreHomeworkCollectionPart(part, { word: "cafeteria" }).correct).toBe(0);
});
