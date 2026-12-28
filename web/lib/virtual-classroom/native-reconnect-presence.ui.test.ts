// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ClassroomRuntimeSnapshot } from "@/lib/classroom-realtime/types";

const fake = vi.hoisted(() => ({ fetch:vi.fn(), remove:vi.fn(), track:vi.fn(),
  handlers: new Map<string,(event:unknown)=>void>() }));
vi.mock("@/lib/app-diagnostics/client",()=>({diagnosticFetch:fake.fetch,recordAppDiagnostic:vi.fn()}));
vi.mock("@/lib/classroom-realtime/shadow-mode",()=>({classroomRealtimeShadowModeEnabled:()=>false}));
vi.mock("@/lib/supabase/client",()=>({createClient:()=>({
  channel:()=>({
    on(_event:string, filter:{event:string}, callback:(data:unknown)=>void) { fake.handlers.set(filter.event,callback);return this; },
    subscribe(callback:(status:string)=>void){callback("SUBSCRIBED");return this;},
    track:fake.track, presenceState:()=>({}),
  }),
  removeChannel:fake.remove,
})}));
import { useClassroomRealtimeShadowPresence } from "@/components/virtual-classroom/useClassroomRealtimeShadowPresence";
const snapshot={sessionId:"vcs_ABC123",stateVersion:5,status:"active",announcement:"Private classroom data"} as ClassroomRuntimeSnapshot;
const Probe=()=> {
  const health=useClassroomRealtimeShadowPresence({sessionId:"vcs_ABC123",classId:"",userId:"student",displayName:"Student",role:"member",initialSnapshot:snapshot,nativeShell:true});
  return createElement("pre",null,JSON.stringify(health));
};
beforeEach(()=>{vi.clearAllMocks();fake.handlers.clear();vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);});
afterEach(()=>vi.unstubAllGlobals());
it.each([{status:403,terminal:"denied"},{status:410,terminal:"ended"}])("clears native state and disconnects on server $status",async({status,terminal})=>{
  const node=document.body.appendChild(document.createElement("div"));const root=createRoot(node);
  const get=()=>JSON.parse(node.textContent||"{}");
  try{
    await act(async()=>root.render(createElement(Probe)));
    expect(get().enabled).toBe(true);expect(get().runtimeSnapshot?.announcement).toBe("Private classroom data");
    fake.fetch.mockResolvedValueOnce(Response.json({error:"No longer admitted"},{status}));
    await act(async()=>{window.dispatchEvent(new Event("offline"));window.dispatchEvent(new Event("online"));});
    expect(get()).toMatchObject({terminal,runtimeSnapshot:null,runtimePatch:null,participants:[]});
    expect(fake.remove).toHaveBeenCalled();
    await act(async()=>fake.handlers.get("runtime:patch")?.({payload:{type:"runtime:patch",sessionId:"vcs_ABC123",stateVersion:6,patch:{announcement:"Late private data"}}}));
    expect(get().runtimePatch).toBeNull();
  }finally{await act(async()=>root.unmount());node.remove();}
});
