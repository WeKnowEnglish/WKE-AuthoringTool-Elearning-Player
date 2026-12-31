import { describe, expect, it } from "vitest";
import { LESSONS, draftKey, freshDraft, parseDraft, objectiveFeedback, opposite } from "./pilot";
describe("debate pilot",()=>{
  it("retains two original cases and six storyboard screens each",()=>{
    expect(Object.keys(LESSONS)).toEqual(["PB01","SB01"]);
    expect(LESSONS.PB01.scenario).toContain("only one set now");
    expect(LESSONS.SB01.scenario).toContain("one extra 30-minute study club each day");
    expect(LESSONS.PB01.steps).toEqual(["Conundrum","Opinion Spectrum","Argument Builder","Debate Duel","Question Master","Final Verdict"]);
    expect(LESSONS.SB01.steps).toEqual(["Conundrum","Secret Roles","Argument Builder","Debate Duel","Question Master","Final Verdict"]);
  });
  it("only scores the objective constraint",()=>{
    expect(objectiveFeedback(LESSONS.PB01,0)?.correct).toBe(true);
    expect(objectiveFeedback(LESSONS.PB01,1)?.correct).toBe(false);
    expect(objectiveFeedback(LESSONS.SB01,1)?.correct).toBe(true);
    expect(objectiveFeedback(LESSONS.SB01,null)).toBe(null);
    expect(opposite("A")).toBe("B");expect(opposite("B")).toBe("A");
  });
  it("resumes independent draft keys and rejects corrupted or out-of-range state",()=>{
    expect(draftKey("PB01")).not.toBe(draftKey("SB01"));
    const sample={...freshDraft(),step:5,reason:"a reason",initial:"A",final:"B",done:true,mode:"teacher"};
    expect(parseDraft(JSON.stringify(sample),LESSONS.PB01)).toEqual(sample);
    expect(parseDraft("{not valid",LESSONS.PB01)).toEqual(freshDraft());
    expect(parseDraft(JSON.stringify({step:100,initial:"C",role:9,limit:-1,reason:"x".repeat(1000),done:true}),LESSONS.PB01)).toEqual({...freshDraft(),reason:"x".repeat(600)});
  });
});
