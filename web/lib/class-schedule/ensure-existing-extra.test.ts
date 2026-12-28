import { beforeEach, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({session:vi.fn(),bootstrap:vi.fn(),slots:vi.fn(),beta:vi.fn(),update:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("@/lib/virtual-classroom/server/session",()=>({
  getActiveVirtualClassroomForClass:fake.session,
  hasTeacherDismissedOccurrence:vi.fn(),
  updateVirtualClassroomSessionPhase:fake.update,
}));
vi.mock("@/lib/virtual-classroom/server/host-bootstrap",()=>({bootstrapVirtualClassroomHost:fake.bootstrap}));
vi.mock("@/lib/virtual-classroom/server/close-session",()=>({finalizeVirtualClassroomSessionClose:vi.fn()}));
vi.mock("@/lib/class-schedule/live-state",()=>({getClassLiveState:vi.fn()}));
vi.mock("@/lib/daily/schedule-bind",()=>({listMeetingSlotsForClassServiceRole:fake.slots}));
vi.mock("@/lib/supabase/service-role-client",()=>({createServiceRoleSupabase:() => {
  const query = {select:()=>query,eq:()=>query,maybeSingle:fake.beta};
  return {from:()=>query};
}}));
vi.mock("@/lib/virtual-classroom/server/class-linked-pilot",()=>({classLinkedNativeCreationEnabled:()=>true}));
import { ensureClassSessionForClock } from "./ensure-session";
beforeEach(() => {
  vi.resetAllMocks();
  fake.beta.mockResolvedValue({ data: { status: "active", expires_at: "2099-01-01T00:00:00Z" }, error: null });
});

it("keeps an existing manually opened Beta class in charge when the schedule ticks", async () => {
  const room = {id:"beta-id",sessionKind:"extra",classPhase:"live",status:"active",joinCode:""};
  fake.session.mockResolvedValue(room);
  const result = await ensureClassSessionForClock({classId:"fixture-class",mode:"auto"});
  expect(result).toEqual({session:room,phase:"live",created:false,promoted:false});
  expect(fake.slots).not.toHaveBeenCalled();
  expect(fake.bootstrap).not.toHaveBeenCalled();
});

it("clears an expired Beta directory record before starting the next class", async () => {
  fake.beta.mockResolvedValue({data:{status:"active",expires_at:"2000-01-01T00:00:00Z"},error:null});
  fake.session.mockResolvedValueOnce({id:"beta-expired",classPhase:"live",joinCode:null,liveblocksRoomId:null})
    .mockResolvedValueOnce({id:"vcs_NEW",classPhase:"live",joinCode:"NEW"});
  await ensureClassSessionForClock({classId:"fixture-class",mode:"extra",teacher:{userId:"host",displayName:"Teacher"}});
  expect(fake.update).toHaveBeenCalledWith("beta-expired","ended");
  expect(fake.bootstrap).toHaveBeenCalledOnce();
});

it("fails closed when the existing Beta runtime cannot be checked", async () => {
  fake.session.mockResolvedValue({id:"beta-id",joinCode:null,liveblocksRoomId:null});
  fake.beta.mockResolvedValue({data:null,error:new Error("Database unavailable")});
  await expect(ensureClassSessionForClock({classId:"fixture-class",mode:"extra"})).rejects.toThrow("Database unavailable");
  expect(fake.update).not.toHaveBeenCalled(); expect(fake.bootstrap).not.toHaveBeenCalled();
});

it.each(["auto", "early", "live", "extra"] as const)("resumes Beta without bootstrapping a second runtime for %s", async (mode) => {
  vi.clearAllMocks();
  const room = { id: "10000000-0000-4000-8000-000000000001", sessionKind: "extra", classPhase: "live", status: "active", joinCode: null, liveblocksRoomId: null };
  fake.session.mockResolvedValue(room);
  expect(await ensureClassSessionForClock({ classId: "fixture-class", mode })).toEqual({ session: room, phase: "live", created: false, promoted: false });
  expect(fake.bootstrap).not.toHaveBeenCalled(); expect(fake.slots).not.toHaveBeenCalled();
});
