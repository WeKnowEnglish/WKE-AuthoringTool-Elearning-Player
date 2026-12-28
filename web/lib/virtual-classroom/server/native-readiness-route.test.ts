import { beforeEach, expect, it, vi } from "vitest";
const fake = vi.hoisted(()=>({native:true,snapshot:vi.fn()}));
vi.mock("next/headers",()=>({cookies:async()=>({get:()=>undefined})}));
vi.mock("@/lib/virtual-classroom/server/session",()=>({getVirtualClassroomSessionById:async()=>({id:"vcs_TEST",status:"active",classId:"class-a", classLinkedNativeRealtime:fake.native})}));
vi.mock("@/lib/virtual-classroom/server/runtime-access",()=>({authorizeVirtualClassroomRuntimeReader:async()=>({role:"host",userId:"teacher"})}));
vi.mock("@/lib/virtual-classroom/server/runtime-snapshot",()=>({getClassroomRuntimeSnapshot:fake.snapshot}));
vi.mock("@/lib/classroom-realtime/shadow-mode",()=>({classroomRealtimeNativeShellAuthorityReady:()=>fake.native}));
import { GET } from "@/app/api/virtual-classroom/[sessionId]/runtime/route";
const request=()=>GET(new Request("https://example.test/api/test?readiness=1"),{params:Promise.resolve({sessionId:"vcs_TEST"})});
beforeEach(()=>{vi.resetAllMocks();fake.native=true;fake.snapshot.mockResolvedValue(null);});
it("returns a recovery error instead of a compatibility selection for a native room with missing state",async()=>{
  const response=await request();expect(response.status).toBe(503);
  expect(await response.json()).not.toHaveProperty("nativeShellReady",false);
  fake.snapshot.mockResolvedValue({status:"active",stateVersion:1});
  expect(await (await request()).json()).toMatchObject({nativeShellReady:true,snapshot:{stateVersion:1}});
});
it("keeps the deliberate legacy selection when native authority is not enabled",async()=>{
  fake.native=false;
  expect(await (await request()).json()).toEqual({nativeShellReady:false});
  expect(fake.snapshot).not.toHaveBeenCalled();
});
