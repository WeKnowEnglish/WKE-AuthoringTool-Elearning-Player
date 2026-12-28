// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => ({ resourceRequest: vi.fn(), select: vi.fn(), slide: vi.fn() }));
vi.mock("next/dynamic", () => ({ default: (load: () => unknown) => () => createElement("div", null,
  String(load).includes("VirtualClassroomDocumentEmbed") ? "Existing writing task" :
  String(load).includes("VirtualClassroomPresentationStage") ? "Image/PDF stage" : "Other activity") }));
vi.mock("@/lib/classroom-resources/client", () => ({
  resourceRequest: fake.resourceRequest,
  useRoomResource: () => ({ room: { resource_id: null, slide_index: 0 }, select: fake.select, slide: fake.slide })
}));
vi.mock("@/components/classroom-resources/ResourceWorkspace", () => ({ ResourceWorkspace: () => null }));
vi.mock("@/lib/virtual-classroom/client/use-classroom-ink", () => ({ useClassroomInk: () => ({
  supported: true, ink: null, error: "", send: vi.fn(),
}) }));
import { VirtualClassroomLearnStage } from "@/components/virtual-classroom/VirtualClassroomLearnStage";
import { ClassroomActivityChooser } from "@/components/virtual-classroom/ClassroomActivityChooser";
import type { ActiveActivityRef } from "@/lib/activity-runtime/active-activity-routing";
let root: Root, node: HTMLDivElement;
const noop=vi.fn(), stage=vi.fn(), setActivity=vi.fn();
const common={
  sessionId: "vcs_SYNTHETIC", classId: "", role: "host" as const, userId:"teacher", displayName:"Synthetic",
  busy:false, learnStage:"whiteboard" as const, learnActivity:null, learnPresentation:null,
  onSetStage:stage, onSetActivity:setActivity, onSetPresentation:noop,
  members:[], activeActivity:null as ActiveActivityRef | null,
};
const button=(label: string)=>Array.from(node.querySelectorAll("button")).find(b=>b.textContent?.trim()===label)!;
beforeEach(()=>{vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);node=document.body.appendChild(document.createElement("div"));root=createRoot(node);
  fake.resourceRequest.mockImplementation(async (request:{action:string})=>request.action==="list"?{resources:[]}:{resource:{id:"new-resource",kind:"document",title:"Shared document"}});
  fake.select.mockResolvedValue(undefined);
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({activities:[{id:"saved",title:"Saved quiz",format:"mcq",playPath:"/pilots/game"}]})));
});
afterEach(async()=>{await act(async()=>root.unmount());node.remove();vi.unstubAllGlobals();vi.clearAllMocks();});
it("uses one teacher activity entry and no legacy document or tabs above the board", async()=>{
  await act(async()=>root.render(createElement(VirtualClassroomLearnStage,common)));
  expect(node.querySelector('[role="tablist"]')).toBeNull();
  expect(node.textContent).not.toContain("Documents & presentations");
  expect(node.textContent).not.toContain("Writing task & collection");
  expect(button("Choose activity")).toBeTruthy();
  expect(node.querySelector('[data-classroom-activity-controls]')).toContain(button("Choose activity"));
  await act(async()=>button("Choose activity").click());
  expect(node.querySelector('[role="dialog"][aria-label="Choose activity"]')).not.toBeNull();
  expect(button("Shared document")).toBeTruthy();
  expect(button("Presentation")).toBeTruthy();
  expect(button("Whiteboard")).toBeTruthy();
  expect(node.textContent).not.toContain("Resume existing writing task");
  await act(async()=>button("Whiteboard").click());
  expect(stage).toHaveBeenCalledWith("whiteboard");
  expect(node.querySelector('[role="dialog"]')).toBeNull();
});
it("keeps saved lesson activities and image/PDF presentation without retired role tools",async()=>{
  await act(async()=>root.render(createElement(VirtualClassroomLearnStage,common)));
  await act(async()=>button("Choose activity").click());
  expect(node.querySelector("details")).not.toBeNull();
  expect(button("Present an image or PDF")).toBeTruthy();
  expect(button("Role cards / Secret Roles")).toBeUndefined();
  const saved=Array.from(node.querySelectorAll("button")).find(b=>b.textContent?.includes("Saved quiz"))!;
  await act(async()=>saved.click());
  expect(setActivity).toHaveBeenCalledWith(expect.objectContaining({activityId:"saved"}));
  expect(node.querySelector('[role="dialog"]')).toBeNull();
});
it("preserves historical writing link without mounting retired editor",async()=>{
  await act(async()=>root.render(createElement(VirtualClassroomLearnStage,{...common,learnStage:"activity",activeActivity:{kind:"document",joinCode:"DOC123",roundId:"r1"} as ActiveActivityRef})));
  expect(node.textContent).toContain("This older activity is read-only.");
  await act(async()=>button("Choose activity").click());
  expect(node.textContent).not.toContain("Resume existing writing task");
  expect(node.querySelectorAll("button").length).toBeGreaterThan(0);
  expect(Array.from(node.querySelectorAll("button")).filter(b=>b.textContent?.trim()==="Shared document")).toHaveLength(1);
});
it("does not expose teacher controls to learners",async()=>{
  await act(async()=>root.render(createElement(VirtualClassroomLearnStage,{...common,role:"member"})));
  expect(button("Choose activity")).toBeUndefined();
  expect(node.querySelector('[data-classroom-activity-chooser]')).toBeNull();
  expect(fake.resourceRequest).not.toHaveBeenCalled();
});
it("common chooser supports a blank classroom or whiteboard and real shared-document creation",async()=>{
  const select=vi.fn().mockResolvedValue(undefined);
  await act(async()=>root.render(createElement(ClassroomActivityChooser,{roomId:"beta-room",onClose:noop,onWhiteboard:noop,onSelectResource:select})));
  await act(async()=>button("Shared document").click());
  const form=node.querySelector("form")!;
  await act(async()=>form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  expect(fake.resourceRequest).toHaveBeenCalledWith(expect.objectContaining({action:"create",kind:"document",roomId:"beta-room"}));
  expect(select).toHaveBeenCalledWith("new-resource");
});

it("never mounts the legacy writing editor in a native classroom and points to saved work",async()=>{
  await act(async()=>root.render(createElement(VirtualClassroomLearnStage,{...common,isolatedDocumentProvider:true,learnStage:"activity",activeActivity:{kind:"document",joinCode:"DOC123",roundId:"r1"} as ActiveActivityRef})));
  expect(node.textContent).not.toContain("Existing writing task");
  expect(node.textContent).toContain("read-only");
  expect(node.querySelector('a[href="/document/r1"]')).not.toBeNull();
  await act(async()=>button("Choose activity").click());
  expect(button("Resume existing writing task")).toBeUndefined();
  expect(button("Shared document")).toBeTruthy();
});
