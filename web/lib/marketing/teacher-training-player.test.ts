import { describe, expect, it } from "vitest";
import { completedSteps, exportTrainingPlan, freshTrainingDraft, hasTrainingProgress, parseTrainingDraft, planComplete, planTiming, PLAN_FIELDS, TRAINING_STEPS } from "./teacher-training-player";
import { MODULE_ONE_SECTIONS } from "./teacher-training-module-one";

describe("interactive teacher training draft", () => {
  it("matches the reviewed six-part module and duration", () => {
    expect(TRAINING_STEPS.map(s => s.id)).toEqual(MODULE_ONE_SECTIONS.map(s => s.id));
    expect(TRAINING_STEPS.reduce((n,s) => n+s.minutes,0)).toBe(70);
    expect(completedSteps(freshTrainingDraft())).toEqual([false, false, false, false, false, false]);
    expect(hasTrainingProgress(freshTrainingDraft())).toBe(false);
  });
  it("requires the complete A01 and exactly ten whole minutes", () => {
    const d = freshTrainingDraft();
    for (const field of PLAN_FIELDS) d.plan[field.key] = "A fictional learning task";
    expect(planComplete(d)).toBe(true);
    d.timing.check = "3";
    expect(planTiming(d)).toEqual({ total: 11, valid: false });
    expect(planComplete(d)).toBe(false);
    d.timing.check = "0";
    d.timing.exchange = "6";
    expect(planTiming(d)).toEqual({ total: 10, valid: false });
    d.timing.check = "1.5";
    expect(planTiming(d).valid).toBe(false);
    d.timing.check = "2"; d.timing.exchange = "4"; d.plan.goal = " ";
    expect(planComplete(d)).toBe(false);
  });
  it("persists all fields and recognizes a started draft before completion", () => {
    const d = freshTrainingDraft();
    d.plan.context = "Fictional A1 group";
    d.categories["0"] = 0;
    expect(hasTrainingProgress(d)).toBe(true);
    expect(parseTrainingDraft(JSON.stringify(d)).plan.context).toBe(d.plan.context);
    expect(parseTrainingDraft(JSON.stringify(d)).categories).toEqual({ "0": 0 });
    expect(parseTrainingDraft(JSON.stringify(d)).finished).toBe(false);
  });
  it("handles corrupt storage, version mismatch and untrusted choice ranges", () => {
    expect(parseTrainingDraft("not JSON")).toEqual(freshTrainingDraft());
    expect(parseTrainingDraft(JSON.stringify({ version: 2 })).step).toBe(0);
    const bad = parseTrainingDraft(JSON.stringify({ version: 1, step: 60, categories: { "0": -1, "1": 1, "2": "3" }, plan: { goal: { junk: true } }, finished: true }));
    expect(bad.step).toBe(0);
    expect(bad.categories).toEqual({ "1": 1 });
    expect(bad.plan.goal).toBe("");
    expect(bad.finished).toBe(false);
  });
  it("exports plain text with visible timing and draft status", () => {
    const draft = freshTrainingDraft(); draft.plan.context = "Fictional classroom";
    expect(exportTrainingPlan(draft)).toContain("Draft — incomplete");
    expect(exportTrainingPlan(draft)).toContain("Fictional classroom");
    expect(exportTrainingPlan(draft)).toContain("Total: 10 minutes");
    expect(exportTrainingPlan(draft)).toContain("not an accredited qualification");
  });
  it("does not require correct multiple-choice answers or score open responses", () => {
    const d = freshTrainingDraft();
    d.opening = "A thought"; d.notice = "Independent use";
    d.categories = { "0": 1, "1": 2, "2": 0 };
    d.scenario = { "0": 0, "1": 0, "2": 1 };
    for (const field of PLAN_FIELDS) d.plan[field.key] = "A reflection";
    d.checkChoices = { "0": 0, "1": 0 }; d.checkOpen = { "0": "One", "1": "Two", "2": "Three" };
    d.rubric = { "0": "Developing", "1": "Not yet", "2": "Ready to try" }; d.reflection = "Revise a step";
    d.finished = true;
    expect(completedSteps(d)).toEqual([true, true, true, true, true, true]);
    expect(parseTrainingDraft(JSON.stringify(d)).finished).toBe(true);
  });
});
