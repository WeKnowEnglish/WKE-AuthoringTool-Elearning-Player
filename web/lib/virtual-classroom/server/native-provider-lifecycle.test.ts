import { afterEach, beforeEach, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({ native: true, legacyAssert: vi.fn(), legacyHost: vi.fn(),
  persist: vi.fn(), phase: vi.fn(), seed: vi.fn(), snapshot: vi.fn(), endSnapshot: vi.fn(),
  endSession: vi.fn(), children: vi.fn(), daily: vi.fn(), mark: vi.fn(), remove: vi.fn(), member: vi.fn(), student: vi.fn() }));
vi.mock("@/lib/classroom-realtime/shadow-mode", () => ({
  classroomRealtimeNativeShellPilotEnabled: () => fake.native,
  classroomRealtimeNativeShellAuthorityReady: () => fake.native,
  classroomRealtimeLifecycleAuthorityPilotEnabled: () => fake.native,
}));
vi.mock("@/lib/virtual-classroom/server/legacy-host-room", () => ({
  assertLegacyClassroomConfigured: fake.legacyAssert, ensureVirtualClassroomHostRoom: fake.legacyHost,
}));
vi.mock("@/lib/virtual-classroom/server/liveblocks-session", () => ({
  markVcSessionEndedInStorage: fake.mark, deleteLiveblocksRooms: fake.remove, ensureVcMember: fake.member,
}));
vi.mock("@/lib/virtual-classroom/server/session", () => ({
  createVirtualClassroomSession: fake.persist, updateVirtualClassroomSessionPhase: fake.phase,
  endVirtualClassroomSession: fake.endSession, listWhiteboardRoomsForClassSession: fake.children,
  getVirtualClassroomSessionByJoinCode: async () => session,
}));
vi.mock("@/lib/virtual-classroom/server/runtime-snapshot", () => ({
  createInitialClassroomRuntimeSnapshot: (value: unknown) => value,
  seedClassroomRuntimeSnapshot: fake.seed, getClassroomRuntimeSnapshot: fake.snapshot,
  endClassroomRuntimeSnapshot: fake.endSnapshot,
}));
vi.mock("@/lib/daily/session-room", () => ({ clearDailyRoomOnSessionEnd: fake.daily }));
vi.mock("@/lib/supabase/server",()=>({createClient:async()=>({auth:{getUser:async()=>({data:{user:{id:"synthetic-student",app_metadata:{role:"student"}}}})}})}));
vi.mock("@/lib/whiteboard/product/access", () => ({ requireWhiteboardStudent: fake.student }));
vi.mock("@/lib/env/liveblocks-server", () => ({ assertLiveblocksSecret: () => { throw new Error("Liveblocks unavailable"); } }));
import { bootstrapVirtualClassroomHost } from "./host-bootstrap";
import { finalizeVirtualClassroomSessionClose } from "./close-session";
import { mintHostCookiesForSession } from "./mint-host-cookies";
import { POST as join } from "@/app/api/virtual-classroom/join/route";
const selectedClassId = "10000000-0000-4000-8000-000000000010";
const teacher = { userId: "synthetic-teacher", displayName: "Teacher" };
const session = { id: "vcs_ABC234", classId: selectedClassId, classLinkedNativeRealtime: true, liveblocksRoomId: "old-room", joinCode: "ABC234", status: "active" as const, classPhase: "live" };
beforeEach(() => {
  vi.resetAllMocks(); fake.native = true;
  vi.stubEnv("VIRTUAL_CLASSROOM_COOKIE_SECRET", "synthetic-native-test-secret");
  vi.stubEnv("CLASSROOM_REALTIME_CLASS_LINKED_NATIVE_PILOT", "true");
  vi.stubEnv("CLASSROOM_REALTIME_NATIVE_CLASS_IDS", selectedClassId);
  fake.seed.mockResolvedValue({ ok: true }); fake.snapshot.mockResolvedValue({ status: "active" });
  fake.phase.mockResolvedValue(null);
  fake.endSnapshot.mockResolvedValue({ status: "ended" }); fake.endSession.mockResolvedValue({ status: "ended" });
  fake.children.mockResolvedValue([]); fake.student.mockResolvedValue({userId:"synthetic-student",displayName:"Student"});
});
afterEach(() => vi.unstubAllEnvs());
it("starts and mints host recovery cookies without a Liveblocks configuration check or room", async () => {
  await bootstrapVirtualClassroomHost({ teacher, classId: selectedClassId });
  await mintHostCookiesForSession({teacher,session:session as never});
  expect(fake.persist).toHaveBeenCalledOnce(); expect(fake.seed).toHaveBeenCalledOnce();
  expect(fake.legacyAssert).not.toHaveBeenCalled(); expect(fake.legacyHost).not.toHaveBeenCalled();
});
it("marks a failed native launch ended instead of creating a legacy fallback", async () => {
  fake.seed.mockResolvedValue({ok:false});
  await expect(bootstrapVirtualClassroomHost({teacher,classId:selectedClassId})).rejects.toThrow("recovery state");
  expect(fake.phase).toHaveBeenCalledWith(expect.any(String),"ended");
  expect(fake.legacyAssert).not.toHaveBeenCalled(); expect(fake.legacyHost).not.toHaveBeenCalled();
});
it("cleans up a launch if snapshot persistence throws", async () => {
  fake.seed.mockRejectedValue(new Error("Persistence unavailable"));
  await expect(bootstrapVirtualClassroomHost({teacher,classId:selectedClassId})).rejects.toThrow("Persistence unavailable");
  expect(fake.phase).toHaveBeenCalledWith(expect.any(String),"ended");
  expect(fake.legacyHost).not.toHaveBeenCalled();
});
it("does not recreate a legacy room when host recovery state is missing", async () => {
  fake.snapshot.mockResolvedValue(null);
  await expect(mintHostCookiesForSession({teacher,session:session as never})).rejects.toThrow("recovery state");
  expect(fake.legacyHost).not.toHaveBeenCalled();
});
it("admits an enrolled learner without Liveblocks and fails closed on lost recovery", async () => {
  const request = () => join(new Request("https://example.test/api/virtual-classroom/join",{method:"POST",body:JSON.stringify({joinCode:"ABC234",nativeClassLinkedSupported:true})}));
  expect((await request()).status).toBe(200);
  expect(fake.student).toHaveBeenCalledWith(selectedClassId); expect(fake.member).not.toHaveBeenCalled();
  fake.snapshot.mockResolvedValue(null);
  expect((await request()).status).toBe(503); expect(fake.member).not.toHaveBeenCalled();
});
it("ends native recovery, directory and Daily without contacting the old provider", async () => {
  fake.mark.mockRejectedValue(new Error("Liveblocks unavailable"));
  await finalizeVirtualClassroomSessionClose(session,teacher.userId);
  expect(fake.endSnapshot).toHaveBeenCalledOnce(); expect(fake.endSession).toHaveBeenCalledOnce(); expect(fake.daily).toHaveBeenCalledOnce();
  expect(fake.mark).not.toHaveBeenCalled(); expect(fake.remove).not.toHaveBeenCalled();
});
it("does not report End or touch another provider when the native end cannot persist", async () => {
  fake.endSnapshot.mockResolvedValue(null);
  await expect(finalizeVirtualClassroomSessionClose(session,teacher.userId)).rejects.toThrow("final realtime state");
  expect(fake.endSession).not.toHaveBeenCalled(); expect(fake.daily).not.toHaveBeenCalled(); expect(fake.mark).not.toHaveBeenCalled();
});
it("native End keeps historical child rooms intact for separate salvage", async () => {
  fake.children.mockResolvedValue(["old-tool"]);
  fake.remove.mockRejectedValue(new Error("Liveblocks unavailable"));
  await finalizeVirtualClassroomSessionClose(session,teacher.userId);
  expect(fake.daily).toHaveBeenCalledOnce();
  expect(fake.children).not.toHaveBeenCalled();expect(fake.remove).not.toHaveBeenCalled();
});
it("rejects unapproved creation and old-room mutation", async () => {
  fake.native = false;
  vi.stubEnv("CLASSROOM_REALTIME_CLASS_LINKED_NATIVE_PILOT", "false");
  await expect(bootstrapVirtualClassroomHost({teacher,classId:selectedClassId})).rejects.toThrow("not enabled");
  await expect(finalizeVirtualClassroomSessionClose({...session,classLinkedNativeRealtime:false},teacher.userId)).rejects.toThrow("read-only");
  expect(fake.persist).not.toHaveBeenCalled(); expect(fake.endSession).not.toHaveBeenCalled();
});

it("marks only newly created allowlisted full rooms and never changes a pre-existing room provider", async () => {
  const created = await bootstrapVirtualClassroomHost({teacher,classId:selectedClassId});
  expect(created.classLinkedNativeRealtime).toBe(true);
  expect(fake.persist).toHaveBeenCalledWith(expect.objectContaining({classId:selectedClassId,classLinkedNativeRealtime:true}));
  await expect(mintHostCookiesForSession({teacher,session:{...session,classLinkedNativeRealtime:false} as never})).rejects.toThrow("retired");
  expect(fake.legacyHost).not.toHaveBeenCalled();
  fake.legacyHost.mockClear();
  vi.stubEnv("CLASSROOM_REALTIME_CLASS_LINKED_NATIVE_PILOT","false");
  fake.native = false;
  await mintHostCookiesForSession({teacher,session:session as never});
  await finalizeVirtualClassroomSessionClose(session,teacher.userId);
  expect(fake.legacyHost).not.toHaveBeenCalled();
  expect(fake.mark).not.toHaveBeenCalled();
});
it("rejects a stale class client and prevents unauthorized native membership", async () => {
  const send = (body:object) => join(new Request("https://example.test/join",{method:"POST",body:JSON.stringify(body)}));
  expect((await send({joinCode:"ABC234"})).status).toBe(409);
  fake.student.mockRejectedValue(new Error("Not enrolled"));
  expect((await send({joinCode:"ABC234",nativeClassLinkedSupported:true})).status).not.toBe(200);
  expect(fake.member).not.toHaveBeenCalled();
});

it("blocks new unapproved and old unmarked rooms while native remains available",async()=>{
  vi.stubEnv("CLASSROOM_LEGACY_OUTER_CREATION_DISABLED","true");
  await expect(bootstrapVirtualClassroomHost({teacher,classId:"10000000-0000-4000-8000-000000000011"})).rejects.toThrow("not enabled");
  expect(fake.persist).not.toHaveBeenCalled();expect(fake.legacyAssert).not.toHaveBeenCalled();
  expect((await bootstrapVirtualClassroomHost({teacher,classId:selectedClassId})).classLinkedNativeRealtime).toBe(true);
  await expect(mintHostCookiesForSession({teacher,session:{...session,classLinkedNativeRealtime:false} as never})).rejects.toThrow("retired");
  expect(fake.legacyHost).not.toHaveBeenCalled();
});

it("never creates a session if independent signing secret is absent", async()=>{
 vi.stubEnv("NODE_ENV","production");vi.stubEnv("VIRTUAL_CLASSROOM_COOKIE_SECRET","");vi.stubEnv("LIVEBLOCKS_SECRET_KEY","historical-vendor-fixture");
 await expect(bootstrapVirtualClassroomHost({teacher,classId:selectedClassId})).rejects.toThrow("signing key");
 expect(fake.persist).not.toHaveBeenCalled();expect(fake.seed).not.toHaveBeenCalled();
});
