import { describe, expect, it } from "vitest";
import { completedPrimarySections, primaryTemplateProgressKey, templateWritingDraftId, unfinishedGradedTemplateParts } from "./template-progress";
import type { GradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";

const saved = {answers:{q:"response"},correct:null,total:1};
describe("template progress reliability",()=>{
  it("does not reuse the legacy homework-only key across students",()=>{
    expect(primaryTemplateProgressKey("a","student-1")).not.toBe(primaryTemplateProgressKey("a","student-2"));
    expect(primaryTemplateProgressKey("a","student-1")).not.toBe(primaryTemplateProgressKey("b","student-1"));
    expect(primaryTemplateProgressKey("a")).toBeNull();
    expect(templateWritingDraftId("a","one")).not.toBe(templateWritingDraftId("a","two"));
  });
  it("derives done state from saved response evidence, not cursor/local flags",()=>{
    expect([...completedPrimarySections(["one","two","three"],{one:saved,two:{answers:{q:"partial"},correct:0,total:4}})]).toEqual(["one"]);
  });
  it("does not count generic collection parts and accepts a unique legacy section ID",()=>{
    const freeze={parts:[{id:"one",sectionId:"primary-writing"},{id:"two",sectionId:"secondary-speaking"},{id:"collection",sectionId:"collection"}],collectionDocument:{parts:[{id:"collection"}]}} as GradedTrackFreezeDocument;
    expect(unfinishedGradedTemplateParts(freeze,{"primary-writing":saved}).map(p=>p.id)).toEqual(["two"]);
    expect(unfinishedGradedTemplateParts(freeze,{"primary-writing":saved,two:saved})).toEqual([]);
  });
  it("counts a speaking recording as one response, not the teacher score maximum",()=>{
    const freeze={parts:[{id:"speaking",sectionId:"community-speaking",kind:"speaking_prompt"}]} as GradedTrackFreezeDocument;
    expect(unfinishedGradedTemplateParts(freeze,{speaking:{answers:{recording:"recording-id"},correct:null,total:8}})).toEqual([]);
  });
  it("requires distinct saved IDs for repeated activities",()=>{
    const freeze={parts:[{id:"first",sectionId:"shared"},{id:"second",sectionId:"shared"}]} as GradedTrackFreezeDocument;
    expect(unfinishedGradedTemplateParts(freeze,{shared:saved,first:saved}).map(p=>p.id)).toEqual(["second"]);
  });
});
