// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({fetch:vi.fn(),legacy:vi.fn(),router:{push:vi.fn(),replace:vi.fn()}}));
vi.mock("next/navigation",()=>({useRouter:()=>fake.router}));
vi.mock("next/dynamic",()=>({default:()=>()=>createElement("div",null,"Native classroom")}));
vi.mock("@/components/virtual-classroom/VirtualClassroomLiveProvider",()=>({VirtualClassroomLiveProvider:()=>{fake.legacy();return null;}}));
vi.mock("@/lib/app-diagnostics/client",()=>({diagnosticFetch:fake.fetch,recordAppDiagnostic:vi.fn()}));
vi.mock("@/lib/classroom-realtime/shadow-mode",async load=>({...await load<typeof import("@/lib/classroom-realtime/shadow-mode")>(),classroomRealtimeNativeShellPilotEnabled:()=>true}));
vi.mock("@/lib/virtual-classroom/client-context",()=>({
  getVirtualClassroomContext:()=>({sessionId:"vcs_TEST",classId:"class-a",joinCode:"TEST",roomId:"old-room",role:"host",userId:"teacher",displayName:"Teacher"}),
  clearVirtualClassroomContext:vi.fn(),setVirtualClassroomContext:vi.fn(),
}));
import { VirtualClassroomSessionGate } from "@/components/virtual-classroom/VirtualClassroomSessionView";
afterEach(()=>{vi.unstubAllGlobals();vi.clearAllMocks();});
it("retries the same native classroom after recovery failure instead of silently rendering Liveblocks",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  window.history.replaceState({},"","/virtual-classroom/vcs_TEST");
  fake.fetch.mockResolvedValueOnce(Response.json({error:"Temporarily unavailable"},{status:503}));
  const node=document.body.appendChild(document.createElement("div"));const root=createRoot(node);
  try{
    await act(async()=>root.render(createElement(VirtualClassroomSessionGate)));
    expect(node.textContent).toContain("Couldn’t reconnect");expect(fake.legacy).not.toHaveBeenCalled();
    fake.fetch.mockResolvedValueOnce(Response.json({nativeShellReady:true,snapshot:{status:"active"}}));
    await act(async()=>node.querySelector<HTMLButtonElement>("button")!.click());
    expect(node.textContent).toContain("Native classroom");expect(fake.legacy).not.toHaveBeenCalled();
  }finally{await act(async()=>root.unmount());node.remove();}
});
