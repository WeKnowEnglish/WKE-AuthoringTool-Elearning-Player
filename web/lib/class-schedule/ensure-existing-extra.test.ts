import { expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({session:vi.fn(),bootstrap:vi.fn(),slots:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("@/lib/virtual-classroom/server/session",()=>({
  getActiveVirtualClassroomForClass:fake.session,
  hasTeacherDismissedOccurrence:vi.fn(),
  updateVirtualClassroomSessionPhase:vi.fn(),
}));
vi.mock("@/lib/virtual-classroom/server/host-bootstrap",()=>({bootstrapVirtualClassroomHost:fake.bootstrap}));
vi.mock("@/lib/virtual-classroom/server/close-session",()=>({finalizeVirtualClassroomSessionClose:vi.fn()}));
vi.mock("@/lib/class-schedule/live-state",()=>({getClassLiveState:vi.fn()}));
vi.mock("@/lib/daily/schedule-bind",()=>({listMeetingSlotsForClassServiceRole:fake.slots}));
vi.mock("@/lib/supabase/service-role-client",()=>({createServiceRoleSupabase:vi.fn()}));
import { ensureClassSessionForClock } from "./ensure-session";

it("keeps an existing manually opened Beta class in charge when the schedule ticks", async () => {
  const room = {id:"beta-id",sessionKind:"extra",classPhase:"live",status:"active",joinCode:""};
  fake.session.mockResolvedValue(room);
  const result = await ensureClassSessionForClock({classId:"fixture-class",mode:"auto"});
  expect(result).toEqual({session:room,phase:"live",created:false,promoted:false});
  expect(fake.slots).not.toHaveBeenCalled();
  expect(fake.bootstrap).not.toHaveBeenCalled();
});
