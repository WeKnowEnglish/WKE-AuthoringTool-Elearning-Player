// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks=vi.hoisted(()=>({auth:vi.fn(), studioUser:vi.fn(), resourceAccess:vi.fn(), request:vi.fn(), classes:vi.fn()}));
vi.mock("next/link",()=>({default:({children,...props}:Record<string,unknown>)=>createElement("a",props,children as never)}));
vi.mock("@/lib/auth/request-auth",()=>({getRequestAuth:mocks.auth}));
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({auth:{getUser:mocks.studioUser}})}));
vi.mock("@/lib/data/teacher-classes",()=>({listTeacherClassOptions:mocks.classes}));
vi.mock("@/lib/data/platform-lexicon",()=>({listPublishedPlatformSearchEntries:async()=>[]}));
vi.mock("@/lib/data/platform-lexicon-overrides",()=>({listMasterLexiconOverrides:async()=>[]}));
vi.mock("@/lib/data/teacher-lexicon",()=>({listTeacherLexiconEntries:async()=>[]}));
vi.mock("@/lib/vocabulary/primary-candidates",()=>({getPrimaryVocabularySearchEntries:()=>[]}));
vi.mock("@/components/teacher/activity-builder/VocabularyListWorkspace",()=>({VocabularyListWorkspace:()=>null}));
vi.mock("@/components/teacher/activity-builder/GuidedAuthoringFlowStepper",()=>({GuidedAuthoringFlowStepper:()=>null}));
vi.mock("@/lib/classroom-resources/access",()=>({resourceAccess:mocks.resourceAccess}));
vi.mock("@/lib/classroom-resources/client",()=>({resourceRequest:mocks.request}));
vi.mock("@/components/classroom-resources/ResourceLibrary",()=>({ResourceLibrary:({initialKind}:{initialKind?:string})=>createElement("div",{ "data-kind":initialKind??"none" })}));

import TeacherBetaCreatePage from "@/app/teacher/(secure)/beta/create/page";
import ClassroomActivitiesPage from "@/app/teacher/(secure)/classroom-activities/page";
import TeacherVocabularyListsPage from "@/app/teacher/(secure)/activity-builder/vocabulary-lists/page";
import { ResourcePicker } from "@/components/classroom-resources/ResourcePicker";
import { adminTeacherPreviewStore } from "@/lib/admin-teacher-preview";

(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
let root: Root, container: HTMLDivElement;
const teacher=(tier:"light"|"plus",beta=false,admin=false)=>({app_metadata:{role:"teacher",teacher_tier:tier,teacher_experience:beta?"beta":undefined,teacher_access_status:"approved",admin}});
beforeEach(()=>{
 vi.clearAllMocks();
 container=document.createElement("div"); document.body.append(container); root=createRoot(container);
 adminTeacherPreviewStore.setPreviewAsTeacherLight(false);
 mocks.resourceAccess.mockResolvedValue({teacherId:"fixture",host:true});
 mocks.classes.mockResolvedValue([{id:"owned-class",title:"My own class"}]);
 mocks.request.mockImplementation(async (payload)=>payload.action==="list"?{resources:[]}:{resource:{id:"created",title:payload.title,kind:payload.kind,state:"AA==",revision:0}});
});
afterEach(async()=>{await act(async()=>root.unmount());container.remove();});
const href=(path:string)=>container.querySelector(`a[href="${path}"]`);
const renderCreate=async(user:unknown)=>{mocks.auth.mockResolvedValue({user});const page=await TeacherBetaCreatePage();await act(async()=>root.render(page));};

describe("shared Create activity chooser",()=>{
 it("maps Beta outcomes to existing routes without exposing the advanced catalog or Explore builder",async()=>{
  await renderCreate(teacher("light",true));
  for(const path of ["/teacher/activity-builder/vocabulary-lists?guided=1","/teacher/beta/create/quiz","/teacher/classroom-activities?new=document","/teacher/classroom-activities?new=presentation","/teacher/activity-builder/tracks/new","/teacher/activity-builder/tracks","/teacher/activity-builder/quizzes","/teacher/activities","/teacher/activity-builder/library"])expect(href(path),path).not.toBeNull();
  expect(href("/teacher/activity-builder")).toBeNull();
  expect(href("/teacher/activity-builder/hotspots")).toBeNull();
 });
 it("preserves the full teacher Explore and advanced catalog entry points, and admin preview stays limited",async()=>{
  await renderCreate(teacher("plus",false,true));expect(href("/teacher/activity-builder/hotspots")).not.toBeNull();expect(href("/teacher/activity-builder")).not.toBeNull();
  await act(async()=>adminTeacherPreviewStore.setPreviewAsTeacherLight(true));
  expect(href("/teacher/activity-builder/hotspots")).toBeNull();expect(href("/teacher/activity-builder")).toBeNull();expect(href("/teacher/activity-builder/quizzes")).not.toBeNull();
 });
 it("does not link ordinary Light teachers to the existing redirect back to Create",async()=>{
  await renderCreate(teacher("light"));expect(href("/teacher/activity-builder/hotspots")).not.toBeNull();expect(href("/teacher/activity-builder")).toBeNull();
 });
 it("uses the same approved-teacher guided entry while preserving direct full and advanced URLs",async()=>{
  for(const role of [teacher("light",true),teacher("light"),teacher("plus"),teacher("plus",false,true)]){
   mocks.studioUser.mockResolvedValue({data:{user:{...role,id:"teacher-owner"}}});
   const page=await TeacherVocabularyListsPage({searchParams:Promise.resolve({guided:"1"})});
   expect(page.props.ownerId).toBe("teacher-owner");
   expect(page.props.children.props).toMatchObject({ownerId:"teacher-owner",guidedEntry:true,classes:[{id:"owned-class",title:"My own class"}]});
  }
  mocks.studioUser.mockResolvedValue({data:{user:{...teacher("plus"),id:"teacher-owner"}}});
  const direct=await TeacherVocabularyListsPage({searchParams:Promise.resolve({})});
  expect(direct.type).toBe("div");
  const advanced=await TeacherVocabularyListsPage({searchParams:Promise.resolve({guided:"1",advanced:"1",activity:"saved-source"})});
  expect(advanced.props.activityId).toBe("saved-source");
  expect(advanced.props.children.type).toBe("div");
 });
 it("validates the typed material entry only after authorization",async()=>{
  const selected=await ClassroomActivitiesPage({searchParams:Promise.resolve({new:"presentation"})});
  expect(selected.props.initialKind).toBe("presentation");expect(mocks.resourceAccess).toHaveBeenCalledOnce();
  const invalid=await ClassroomActivitiesPage({searchParams:Promise.resolve({new:"unknown"})});
  expect(invalid.props.initialKind).toBeNull();
  mocks.resourceAccess.mockRejectedValueOnce(new Error("No teacher access"));
  await expect(ClassroomActivitiesPage({searchParams:Promise.resolve({new:"document"})})).rejects.toThrow("No teacher access");
 });
 it("preselects a material type but only creates after explicit titled form confirmation",async()=>{
  const onSelect=vi.fn().mockResolvedValue(undefined);
  await act(async()=>root.render(createElement(ResourcePicker,{initialKind:"presentation",onSelect})));
  expect(container.querySelector<HTMLInputElement>("input")?.value).toBe("Presentation");
  expect(mocks.request.mock.calls.map(([p])=>p.action)).toEqual(["list"]);
  const cancel=[...container.querySelectorAll("button")].find(b=>b.textContent==="Cancel")!;
  await act(async()=>cancel.click());expect(container.querySelector("form")).toBeNull();expect(mocks.request.mock.calls.map(([p])=>p.action)).toEqual(["list"]);
  const documentButton=[...container.querySelectorAll("button")].find(b=>b.textContent==="Shared document")!;
  await act(async()=>documentButton.click());
  await act(async()=>container.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  expect(mocks.request).toHaveBeenLastCalledWith(expect.objectContaining({action:"create",kind:"document",title:"Shared document"}));expect(onSelect).toHaveBeenCalledWith("created");
 });
});
