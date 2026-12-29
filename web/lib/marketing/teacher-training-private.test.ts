import { describe, expect, it } from "vitest";
import { TEACHER_TRAINING_MODULES } from "./teacher-training";
import { parsePrivateTrainingBundle, splitModuleSections } from "./teacher-training-private.server";
const synthetic = () => ({ schemaVersion: 1, modules: TEACHER_TRAINING_MODULES.slice(1).map(module => ({number:module.number,title:module.title,content:"Synthetic intro\n## Check\nSynthetic question",answerGuide:"Synthetic answer",next:"Synthetic next"})) });
describe("private training data contract", () => {
  it("validates all nine ordered modules and keeps answers separate", () => {
    const parsed = parsePrivateTrainingBundle(JSON.stringify(synthetic()));
    expect(parsed?.map(item => item.number)).toEqual([2,3,4,5,6,7,8,9,10]);
    expect(parsed?.[0].answerGuide).toBe("Synthetic answer");
    expect(parsed?.[0].content).not.toContain("Synthetic answer");
  });
  it("fails closed for malformed, duplicate, incomplete and mismatched bundles", () => {
    expect(parsePrivateTrainingBundle("not JSON")).toBeNull();
    const missing = synthetic(); missing.modules.pop();
    expect(parsePrivateTrainingBundle(JSON.stringify(missing))).toBeNull();
    const duplicate = synthetic(); duplicate.modules[8] = duplicate.modules[0];
    expect(parsePrivateTrainingBundle(JSON.stringify(duplicate))).toBeNull();
    const wrong = synthetic(); wrong.modules[0].title = "Wrong title";
    expect(parsePrivateTrainingBundle(JSON.stringify(wrong))).toBeNull();
    const noAnswers = synthetic(); noAnswers.modules[0].answerGuide = "";
    expect(parsePrivateTrainingBundle(JSON.stringify(noAnswers))).toBeNull();
  });
  it("makes the top-level sections individually browsable", () => {
    expect(splitModuleSections("Intro\n## One\nA\n### Example\nB\n## Two\nC")).toEqual([
      {id:"introduction",title:"Introduction",markdown:"Intro"},
      {id:"section-1",title:"One",markdown:"A\n### Example\nB"},
      {id:"section-2",title:"Two",markdown:"C"}
    ]);
  });
});
