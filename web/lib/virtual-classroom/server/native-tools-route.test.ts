import { beforeEach, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({native:true, standalone:false, memberCheck:vi.fn(), legacyAdapterLoads:0, mirrorAdapterLoads:0, apply:vi.fn(), legacy:vi.fn(), mirror:vi.fn(), roster:vi.fn(), after:[] as Promise<unknown>[]}));
vi.mock("next/headers",()=>({cookies:async()=>({get:()=>undefined})}));
vi.mock("next/server",async load=>({...await load<typeof import("next/server")>(),after:(fn:()=>Promise<unknown>)=>fake.after.push(fn())}));
vi.mock("@/lib/virtual-classroom/session-cookie",()=>({vcHostMatchesJoinCode:()=>true,decodeVcMemberToken:()=>({role:"host",sessionId:"vcs_TEST",joinCode:"TEST",userId:"teacher"}),VC_HOST_COOKIE:"host",VC_MEMBER_COOKIE:"member"}));
vi.mock("@/lib/virtual-classroom/server/runtime-access",()=>({authorizeVirtualClassroomRuntimeReader:async()=>({role:"host",userId:"teacher"})}));
vi.mock("@/lib/virtual-classroom/server/session",()=>({getVirtualClassroomSessionById:async()=>({id:"vcs_TEST",status:"active",classId:fake.standalone?null:"class-a",standaloneNativeRealtime:fake.standalone,classLinkedNativeRealtime:!fake.standalone&&fake.native,joinCode:"TEST",liveblocksRoomId:"old-room"})}));
vi.mock("@/lib/virtual-classroom/server/tools",()=>{fake.legacyAdapterLoads++;return {applyVcToolCommand:fake.legacy};});
vi.mock("@/lib/virtual-classroom/server/runtime-mirror",()=>{fake.mirrorAdapterLoads++;return {mirrorVcRuntimePatchToLiveblocks:fake.mirror};});
vi.mock("@/lib/virtual-classroom/server/runtime-snapshot",()=>({
  applyClassroomRuntimeCommand:fake.apply,
  classroomRuntimeCommandAuthorityKind:()=>"tool",
  classroomRuntimeCommandRequiresRoster:(cmd:{type:string})=>cmd.type==="PICK",
  queueClassroomRuntimeSnapshotSync:vi.fn(),
}));
vi.mock("@/lib/classroom-realtime/shadow-mode",()=>({
  classroomRealtimeNativeShellPilotEnabled:()=>fake.native,classroomRealtimeNativeShellAuthorityReady:()=>fake.native,
  classroomRealtimeParticipantRegistryPilotEnabled:()=>!fake.standalone,classroomRealtimeAuthorityPilotEnabled:()=>!fake.standalone,
  classroomRealtimeToolAuthorityPilotEnabled:()=>!fake.standalone,classroomRealtimeStatusPilotEnabled:()=>!fake.standalone,
}));
vi.mock("@/lib/virtual-classroom/server/participant-registry",()=>({listActiveClassroomStudentIds:fake.roster}));
vi.mock("@/lib/virtual-classroom/server/standalone-membership",()=>({hasNativeStandaloneMember:fake.memberCheck}));
vi.mock("@/lib/classroom-realtime/server/broadcast",()=>({broadcastClassroomRealtimeEvent:async()=>true,broadcastClassroomRuntimeUpdate:async()=>true}));
vi.mock("@/lib/classroom-realtime/events",()=>({snapshotEvent:()=>({})}));
import { POST } from "@/app/api/virtual-classroom/[sessionId]/tools/route";
const send=(type="SET_TIMER_VISIBLE")=>POST(new Request("https://example.test/api/test",{method:"POST",body:JSON.stringify({type})}),{params:Promise.resolve({sessionId:"vcs_TEST"})});
beforeEach(()=>{vi.resetAllMocks();fake.native=true;fake.standalone=false;fake.after=[];fake.roster.mockResolvedValue([]);fake.apply.mockResolvedValue({handled:true,ok:true,patch:{},changed:[],snapshot:{stateVersion:1}});});
it("commits native tools without writing or mirroring the old provider",async()=>{
  const response=await send();await Promise.all(fake.after);
  expect(response.status).toBe(200);expect(await response.json()).toMatchObject({compatibilityMirror:"disabled"});
  expect(fake.legacy).not.toHaveBeenCalled();expect(fake.mirror).not.toHaveBeenCalled();
  expect(fake.legacyAdapterLoads).toBe(0);expect(fake.mirrorAdapterLoads).toBe(0);
});
it("uses an authoritative empty roster instead of falling back to Liveblocks",async()=>{
  expect((await send("PICK")).status).toBe(200);await Promise.all(fake.after);
  expect(fake.apply).toHaveBeenCalledWith(expect.objectContaining({activeStudentIds:[]}));expect(fake.legacy).not.toHaveBeenCalled();
});
it("does not use an old provider when the native roster or command is unavailable",async()=>{
  fake.roster.mockRejectedValue(new Error("Offline"));expect((await send("PICK")).status).toBe(503);
  fake.apply.mockResolvedValue({handled:false});expect((await send()).status).toBe(400);
  expect(fake.legacy).not.toHaveBeenCalled();expect(fake.mirror).not.toHaveBeenCalled();
  expect(fake.legacyAdapterLoads).toBe(0);expect(fake.mirrorAdapterLoads).toBe(0);
});
it("does not change old unmarked rooms",async()=>{
  fake.native=false;expect((await send()).status).toBe(410);await Promise.all(fake.after);
  expect(fake.mirror).not.toHaveBeenCalled();expect(fake.apply).not.toHaveBeenCalled();
});

it("rejects unmarked rooms even for unsupported native commands",async()=>{
  fake.native=false;fake.apply.mockResolvedValue({handled:false});fake.legacy.mockResolvedValue({ok:true});
  expect((await send()).status).toBe(410);await Promise.all(fake.after);
  expect(fake.legacyAdapterLoads).toBe(0);expect(fake.legacy).not.toHaveBeenCalled();
});
it("uses native standalone tools and a membership-filtered roster without class rollout flags",async()=>{
  fake.native=false;fake.standalone=true;fake.roster.mockResolvedValue(["admitted","revoked"]);
  fake.memberCheck.mockImplementation(async (_session:string,user:string)=>user==="admitted");
  const response=await send("PICK");await Promise.all(fake.after);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({authority:"supabase",compatibilityMirror:"disabled"});
  expect(fake.apply).toHaveBeenCalledWith(expect.objectContaining({activeStudentIds:["admitted"]}));
  expect(fake.legacy).not.toHaveBeenCalled();expect(fake.mirror).not.toHaveBeenCalled();
});
