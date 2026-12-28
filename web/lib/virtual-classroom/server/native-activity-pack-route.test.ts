import { beforeEach, expect, it, vi } from "vitest";
const m=vi.hoisted(()=>({native:true,session:{id:"vcs_TEST",classId:"class-a",liveblocksRoomId:"old-room"}, reader:vi.fn(),snapshot:vi.fn(),storage:vi.fn(),activity:vi.fn()}));
vi.mock("next/headers",()=>({cookies:async()=>({get:()=>undefined})}));
vi.mock("@/lib/virtual-classroom/server/session",()=>({getVirtualClassroomSessionById:async()=>({...m.session,classLinkedNativeRealtime:m.native})}));
vi.mock("@/lib/virtual-classroom/server/runtime-access",()=>({authorizeVirtualClassroomRuntimeReader:m.reader}));
vi.mock("@/lib/classroom-realtime/shadow-mode",()=>({classroomRealtimeNativeShellPilotEnabled:()=>m.native,classroomRealtimeNativeShellAuthorityReady:()=>m.native}));
vi.mock("@/lib/virtual-classroom/server/runtime-snapshot",()=>({getClassroomRuntimeSnapshot:m.snapshot}));
vi.mock("@/lib/liveblocks/server-client",()=>({getLiveblocksServerClient:()=>({getStorageDocument:m.storage})}));
vi.mock("@/lib/supabase/service-role-client",()=>({createServiceRoleSupabase:()=>({})}));
vi.mock("@/lib/studio-activities/load",()=>({getStudioActivityById:m.activity}));
vi.mock("@liveblocks/client",()=>{throw new Error("Provider-neutral activity read imported Liveblocks client");});
import {GET} from "@/app/api/virtual-classroom/[sessionId]/learn-activity/pack/route";
const choice={activityId:"activity-a",format:"learning_track",title:"Saved track",playPath:"/pilots/track"};
const request=()=>GET(new Request("https://preview.example/api/test"),{params:Promise.resolve({sessionId:"vcs_TEST"})});
beforeEach(()=>{vi.resetAllMocks();m.native=true;
  m.reader.mockResolvedValue({role:"member",userId:"student"});
  m.snapshot.mockResolvedValue({status:"active",learnStage:"activity",learnActivity:choice});
  m.activity.mockResolvedValue({id:"activity-a",title:"Saved track",format:"learning_track",playPath:"/pilots/track",pack:{screens:[]}});
});
it("native room reads the durable shared activity without any Liveblocks access",async()=>{
  const response=await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({activityId:choice.activityId,pack:{screens:[]}});
  expect(m.snapshot).toHaveBeenCalledWith(m.session.id);
  expect(m.storage).not.toHaveBeenCalled();
});
it("missing native snapshot does not fall back to Liveblocks",async()=>{
  m.snapshot.mockResolvedValue(null);
  expect((await request()).status).toBe(503);
  expect(m.storage).not.toHaveBeenCalled();
  expect(m.activity).not.toHaveBeenCalled();
});
it("does not expose former activity when teacher returned to whiteboard",async()=>{
  m.snapshot.mockResolvedValue({status:"active",learnStage:"whiteboard",learnActivity:choice});
  expect((await request()).status).toBe(404);
  expect(m.activity).not.toHaveBeenCalled();
  expect(m.storage).not.toHaveBeenCalled();
});
it("requires current room authorization before accessing either provider or the pack",async()=>{
  m.reader.mockResolvedValue(null);
  expect((await request()).status).toBe(403);
  expect(m.snapshot).not.toHaveBeenCalled();
  expect(m.storage).not.toHaveBeenCalled();
  expect(m.activity).not.toHaveBeenCalled();
});
it("keeps old compatibility rooms intact while they remain on their explicit transport",async()=>{
  m.native=false; m.storage.mockResolvedValue({runtime:{learnActivity:choice}});
  expect((await request()).status).toBe(200);
  expect(m.storage).toHaveBeenCalledWith(m.session.liveblocksRoomId,"json");
  expect(m.snapshot).not.toHaveBeenCalled();
});
