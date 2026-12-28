import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks=vi.hoisted(()=>({session:vi.fn()}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
vi.mock("@/lib/auth/student-action-auth-server",()=>({resolveStudentActionSession:mocks.session}));
import { saveHomeworkTemplatePart, finalizeHomeworkTemplateSubmission } from "./homework-template-submission";
import { seedGradedFromTemplate } from "@/lib/activity-tracks/seed-graded";
import { buildGradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";
import { HOMEWORK_TEMPLATE_ONE } from "@/lib/homework-templates/homework-template-one";
import { SECONDARY_HOMEWORK_ONE } from "@/lib/homework-templates/secondary-homework-one";
import { getHomeworkTemplateDefinition, type HomeworkTemplateId } from "@/lib/homework-templates/registry";

function fixture() {
  const track=seedGradedFromTemplate({trackId:"two-parts",title:"Template reliability",templateId:"homework-template-one"});
  track.parts=track.parts.slice(0,2);
  const freeze=buildGradedTrackFreezeDocument(track);
  const ids=freeze.parts.map(part=>part.sectionId);
  const first={answers:{q:"saved"},correct:1,total:1};
  const existing={status:"in_progress",updated_at:"2026-12-28T00:00:00Z",content:{schemaVersion:1,parts:{[ids[0]!]:first}}};
  const payload={type:"graded_track",title:freeze.title,sectionCount:2,originTemplateId:freeze.originTemplateId,level:"primary",document:freeze,frozenAt:"2026-12-28T00:00:00Z"};
  const homework={id:"assignment",class_id:"class",status:"assigned",payload,target_student_ids:["learner"]};
  const updates=vi.fn();const filters:Array<[string,unknown]>=[];
  const from=vi.fn((table:string)=>{
    let updated=false;
    const chain={
      select:()=>chain,
      eq:(key:string,value:unknown)=>{filters.push([key,value]);return chain},
      maybeSingle:async()=>({data:table==="class_homework"?homework:updated?{updated_at:"2026-12-28T00:00:01Z"}:existing,error:null}),
      update:(row:unknown)=>{updated=true;updates(row);return chain},
    };return chain;
  });
  const rpc=vi.fn(async(name:string)=>name==="student_class_memberships"?{data:[{class_id:"class"}],error:null}:{data:null,error:{message:"Unexpected finalization"}});
  mocks.session.mockResolvedValue({ok:true,user:{id:"learner",app_metadata:{role:"student"}},supabase:{from,rpc}});
  return {ids,first,existing,homework,updates,filters,rpc};
}

function standaloneFixture(templateId: HomeworkTemplateId) {
  const f = fixture();
  const definition = getHomeworkTemplateDefinition(templateId)!;
  Object.assign(f.homework, { payload: { type: "homework_template", templateId,
    title: definition.title, sectionCount: definition.sectionCount,
    document: templateId === "homework-template-one" ? HOMEWORK_TEMPLATE_ONE : SECONDARY_HOMEWORK_ONE,
    frozenAt: "2026-12-28T00:00:00Z" } });
  f.existing.content.parts = {};
  const last = definition.parts.at(-1)!;
  const snapshot = { answers: { response: "saved response or recording" }, correct: null, total: 1 };
  f.rpc.mockImplementation(async (name: string) => name === "student_class_memberships"
    ? { data: [{ class_id: "class" }], error: null }
    : { data: { receipt: { homeworkId: "assignment", format: "homework_template", status: "submitted",
      submittedAt: "2026-12-28T00:00:01Z", completedAt: "2026-12-28T00:00:01Z",
      duplicate: false, reconciled: false, rewardReceipt: null } }, error: null } as never);
  return { ...f, definition, last, snapshot };
}

describe("template save recovery and finalization guard",()=>{
  beforeEach(()=>vi.clearAllMocks());
  it("does not mark a stale same-part write as saved",async()=>{
    const f=fixture();const result=await saveHomeworkTemplatePart({homeworkId:"assignment",partId:f.ids[0]!,snapshot:{...f.first,answers:{q:"different"}},expectedPart:null});
    expect(result).toMatchObject({ok:false,error:expect.stringContaining("saved elsewhere")});
    expect(f.updates).not.toHaveBeenCalled();
  });
  it("uses a conditional draft update and keeps other saved parts",async()=>{
    const f=fixture();const newPart={answers:{a:"new"},correct:1,total:1};
    expect(await saveHomeworkTemplatePart({homeworkId:"assignment",partId:f.ids[1]!,snapshot:newPart,expectedPart:null})).toEqual({ok:true});
    expect(f.updates).toHaveBeenCalledWith(expect.objectContaining({content:{schemaVersion:1,parts:{[f.ids[0]!]:f.first,[f.ids[1]!]:newPart}}}));
    expect(f.filters).toContainEqual(["status","in_progress"]);
    expect(f.filters).toContainEqual(["updated_at",f.existing.updated_at]);
  });
  it("does not finalize a template-only graded track with a missing saved segment",async()=>{
    const f=fixture();expect(await finalizeHomeworkTemplateSubmission({homeworkId:"assignment"})).toMatchObject({ok:false,error:expect.stringContaining("Save this activity before submitting")});
    expect(f.rpc.mock.calls.filter(([name])=>name==="finalize_homework_template_submission")).toHaveLength(0);
  });
  for (const templateId of ["homework-template-one", "secondary-homework-template-one"] as const) {
    it(`${templateId}: jumping to the last part cannot submit missing earlier responses`, async () => {
      const f = standaloneFixture(templateId);
      const result = await saveHomeworkTemplatePart({ homeworkId: "assignment", partId: f.last.id,
        snapshot: f.snapshot, expectedPart: null, submit: true });
      expect(result).toMatchObject({ ok: false, error: expect.stringContaining("Save this activity before submitting") });
      expect(f.rpc.mock.calls.filter(([name]) => name === "finalize_homework_template_submission")).toHaveLength(0);
    });
    it(`${templateId}: direct finalization also requires every saved part`, async () => {
      const f = standaloneFixture(templateId);
      f.existing.content.parts[f.last.id] = { answers: { response: "saved" }, correct: 1, total: 1 };
      expect(await finalizeHomeworkTemplateSubmission({ homeworkId: "assignment" })).toMatchObject({
        ok: false, error: expect.stringContaining("Save this activity before submitting"),
      });
      expect(f.rpc.mock.calls.filter(([name]) => name === "finalize_homework_template_submission")).toHaveLength(0);
    });
    it(`${templateId}: allows complete evidence and a submitted retry`, async () => {
      const f = standaloneFixture(templateId);
      for (const part of f.definition.parts) f.existing.content.parts[part.id] = {
        answers: { response: "saved" }, correct: 1, total: part.id === "community-speaking" ? 8 : 1,
      };
      expect(await finalizeHomeworkTemplateSubmission({ homeworkId: "assignment" })).toMatchObject({ ok: true });
      f.existing.status = "submitted";
      // Historical receipts may predate completeness checks. Let the existing
      // idempotent finalizer return their receipt without rewriting answers.
      f.existing.content.parts = {};
      expect(await finalizeHomeworkTemplateSubmission({ homeworkId: "assignment" })).toMatchObject({ ok: true });
    });
  }
  it("requires only the sections in a shortened frozen Primary template", async () => {
    const f = standaloneFixture("homework-template-one");
    const section = HOMEWORK_TEMPLATE_ONE.sections.at(-1)!;
    Object.assign(f.homework.payload, { document: { ...HOMEWORK_TEMPLATE_ONE, sections: [{ ...section, order: 1 }] }, sectionCount: 1 });
    expect(await saveHomeworkTemplatePart({ homeworkId: "assignment", partId: section.id,
      snapshot: f.snapshot, expectedPart: null, submit: true })).toMatchObject({ ok: true });
  });
});
