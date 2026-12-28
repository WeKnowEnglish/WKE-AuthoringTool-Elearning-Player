import { describe, expect, it } from "vitest";
import { hasPendingGrades, mergeHomeworkReviewRoster, summarizeHomeworkReview, type ReviewRow } from "./homework-review-roster";
const roster=[{studentId:"a",displayName:"A"},{studentId:"b",displayName:"B"},{studentId:"c",displayName:"C"}];
const row=(studentId:string,status:ReviewRow["status"],needsReview=false):ReviewRow=>({studentId,displayName:studentId,status,needsReview});
describe("homework review roster",()=>{
 it("uses assignment targets, excludes unassigned absent learners, and retains real past work",()=>{
  const merged=mergeHomeworkReviewRoster(roster,["a","b"],[row("a","submitted",true),row("c","not_started"),row("d","submitted",true)]);
  expect(merged.map(r=>[r.studentId,r.status,r.historical])).toEqual([["a","submitted",false],["b","not_started",false],["d","submitted",true]]);
  expect(summarizeHomeworkReview(merged)).toEqual({assigned:2,submitted:1,notStarted:1,drafts:0,needsReview:2});
 });
 it("counts actual drafts without pretending they are submitted or reviewed",()=>{
  expect(summarizeHomeworkReview(mergeHomeworkReviewRoster(roster,null,[row("a","in_progress",true)]))).toEqual({assigned:3,submitted:0,notStarted:2,drafts:1,needsReview:0});
 });
 it("does not infer missing marks from feedback; zero is a genuine reviewed score",()=>{
  const parts=[{id:"x",maxScore:5},{id:"y",maxScore:3}];expect(hasPendingGrades(parts,{x:{score:0,maxScore:5}})).toBe(true);expect(hasPendingGrades(parts,{x:{score:0,maxScore:5},y:{score:2,maxScore:3}})).toBe(false);expect(hasPendingGrades(parts,{x:{score:0,maxScore:5},y:{score:2,maxScore:4}})).toBe(true);
 });
});
