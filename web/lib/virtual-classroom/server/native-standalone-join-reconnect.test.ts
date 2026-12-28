import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import type { VirtualClassroomSessionRecord } from "@/lib/virtual-classroom/domain";

const fx = vi.hoisted(() => ({
  host: "10000000-0000-4000-8000-000000000001",
  student: "10000000-0000-4000-8000-000000000002",
  outsider: "10000000-0000-4000-8000-000000000003",
  user: null as string | null,
  ready: true,
  room: null as VirtualClassroomSessionRecord | null,
  snapshot: null as {status: string; stateVersion: number} | null,
  rpc: vi.fn(), persist: vi.fn(), phase: vi.fn(), seed: vi.fn(),
  legacy: vi.fn(), legacyAssert: vi.fn(), legacyEnd: vi.fn(), legacyDelete: vi.fn(),
  closeDaily: vi.fn(), endSnapshot: vi.fn(), endSession: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({get: () => undefined}) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({
  auth: { getUser: async () => ({ data: { user: fx.user ? {
    id: fx.user, app_metadata: {role: fx.user === fx.host ? "teacher" : "student", teacher_access_status:"approved",teacher_tier:"plus"},
    user_metadata: {display_name: fx.user === fx.host ? "Teacher" : "Learner"}
  } : null }, error: null }) }
}) }));
vi.mock("@/lib/supabase/service-role-client", () => ({ createServiceRoleSupabase: () => ({ rpc: fx.rpc }) }));
vi.mock("@/lib/virtual-classroom/server/access", () => ({
  requireVirtualClassroomSessionHost: async (s: VirtualClassroomSessionRecord) => {
    if (fx.user !== s.createdBy) throw new Error("Not owner");
    return {userId: fx.host, displayName:"Teacher"};
  },
}));
vi.mock("@/lib/whiteboard/product/access", () => ({requireWhiteboardStudent: async () => {throw new Error("Not enrolled");}}));
vi.mock("@/lib/classroom-realtime/shadow-mode", () => ({
  classroomRealtimeNativeShellPilotEnabled: () => fx.ready,
  classroomRealtimeNativeShellAuthorityReady: () => fx.ready,
  classroomRealtimeLifecycleAuthorityPilotEnabled: () => fx.ready,
}));
vi.mock("@/lib/virtual-classroom/server/session", () => ({
  createVirtualClassroomSession: fx.persist, updateVirtualClassroomSessionPhase: fx.phase,
  getVirtualClassroomSessionByJoinCode: async (code: string) => fx.room?.joinCode === code ? fx.room : null,
  getVirtualClassroomSessionById: async (id: string) => fx.room?.id === id ? fx.room : null,
  endVirtualClassroomSession: fx.endSession, listWhiteboardRoomsForClassSession: async () => [],
}));
vi.mock("@/lib/virtual-classroom/server/runtime-snapshot", () => ({
  createInitialClassroomRuntimeSnapshot: () => ({status:"active",stateVersion:1}),
  seedClassroomRuntimeSnapshot: fx.seed, getClassroomRuntimeSnapshot: async () => fx.snapshot,
  endClassroomRuntimeSnapshot: fx.endSnapshot,
}));
vi.mock("@/lib/virtual-classroom/server/legacy-host-room", () => ({
  assertLegacyClassroomConfigured: fx.legacyAssert, ensureVirtualClassroomHostRoom: fx.legacy,
}));
vi.mock("@/lib/virtual-classroom/server/liveblocks-session", () => ({
  ensureVcMember: fx.legacy, markVcSessionEndedInStorage: fx.legacyEnd, deleteLiveblocksRooms: fx.legacyDelete,
}));
vi.mock("@/lib/env/liveblocks-server", () => ({assertLiveblocksSecret: fx.legacyAssert}));
vi.mock("@/lib/daily/session-room", () => ({clearDailyRoomOnSessionEnd: fx.closeDaily}));

import { bootstrapVirtualClassroomHost } from "./host-bootstrap";
import { finalizeVirtualClassroomSessionClose } from "./close-session";
import { POST as join } from "@/app/api/virtual-classroom/join/route";
import { POST as restore } from "@/app/api/virtual-classroom/[sessionId]/restore/route";
import { GET as runtime } from "@/app/api/virtual-classroom/[sessionId]/runtime/route";
import { resolveDailyIdentity } from "@/lib/daily/authorize-token";
import { revokeNativeStandaloneMember } from "./standalone-membership";

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema realtime;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select null::uuid$$;
    create function realtime.topic() returns text language sql stable as $$select ''::text$$;
    create table realtime.messages(extension text);
    alter table realtime.messages enable row level security;
    create table public.class_sessions(id text primary key,class_id uuid,status text,
      ended_at timestamptz,join_code text,created_by text);`);
  await db.exec(readFileSync(new URL("../../../supabase/migrations/20261228100000_native_standalone_classroom_memberships.sql",import.meta.url),"utf8"));
},30000);
afterAll(async () => db.close());
afterEach(() => vi.unstubAllEnvs());
beforeEach(async () => {
  vi.resetAllMocks(); fx.user=fx.host; fx.ready=true; fx.room=null; fx.snapshot=null;
  vi.stubEnv("CLASSROOM_REALTIME_STANDALONE_NATIVE_PILOT","true");
  vi.stubEnv("CLASSROOM_REALTIME_NATIVE_STANDALONE_HOST_IDS",fx.host);
  vi.stubEnv("VIRTUAL_CLASSROOM_COOKIE_SECRET","native-standalone-test-secret");
  await db.exec("truncate public.classroom_standalone_memberships,public.class_sessions,auth.users");
  await db.query("insert into auth.users values($1),($2),($3)",[fx.host,fx.student,fx.outsider]);
  fx.rpc.mockImplementation(async (name:string, args:Record<string,string>) => {
    try{
      const order:Record<string,string[]> = {
        admit_standalone_classroom_member:["p_session_id","p_join_code","p_user_id"],
        has_standalone_classroom_member:["p_session_id","p_user_id"],
        revoke_standalone_classroom_member:["p_session_id","p_host_id","p_user_id"],
      };
      const keys=order[name]; if(!keys) throw Error("unexpected RPC");
      const result=await db.query<{allowed:boolean}>(`select public.${name}(${keys.map((_,i)=>"$"+(i+1)).join(",")}) as allowed`,keys.map(k=>args[k]));
      return {data:result.rows[0].allowed,error:null};
    }catch(error){return {data:null,error};}
  });
  fx.persist.mockImplementation(async (p: {id:string;joinCode:string;liveblocksRoomId:string;classId:null;standaloneNativeRealtime?:boolean;createdBy:string;title:string})=>{
    await db.query("insert into class_sessions values($1,null,'active',null,$2,$3,$4)",[p.id,p.joinCode,p.createdBy,p.standaloneNativeRealtime===true]);
    fx.room={...p,classLessonId:null,status:"active",classPhase:"live",sessionKind:"extra",createdAt:new Date().toISOString(),endedAt:null,meetingSlotId:null,occurrenceStartsAt:null,occurrenceEndsAt:null};
  });
  fx.seed.mockImplementation(async ()=>{fx.snapshot={status:"active",stateVersion:1};return {ok:true};});
  fx.endSnapshot.mockImplementation(async ()=>{fx.snapshot={status:"ended",stateVersion:2};return fx.snapshot;});
  fx.endSession.mockImplementation(async ()=>{await db.exec("update class_sessions set status='ended',ended_at=now()");fx.room={...fx.room!,status:"ended",endedAt:new Date().toISOString()};return fx.room;});
});
const open=()=>bootstrapVirtualClassroomHost({teacher:{userId:fx.host,displayName:"Teacher"},classId:null,standaloneNativeRealtime:true});
const sendJoin=(code:string)=>join(new Request("https://preview.test/api/virtual-classroom/join",{method:"POST",body:JSON.stringify({joinCode:code,nativeStandaloneSupported:true,userId:fx.host,role:"host"})}));
const restoreRoom=()=>restore(new Request("https://preview.test/restore",{method:"POST",body:JSON.stringify({userId:fx.host,role:"host"})}),{params:Promise.resolve({sessionId:fx.room!.id})});
const readRuntime=()=>runtime(new Request("https://preview.test/runtime?readiness=1"),{params:Promise.resolve({sessionId:fx.room!.id})});
const daily=()=>resolveDailyIdentity({...fx.room!,dailyRoomName:null,dailyRoomUrl:null,dailyRoomCreatedAt:null,dailyRoomExpiresAt:null,recordingEnabled:false,transcriptionEnabled:false});
it("creates, joins, refreshes without cookies, reconnects video and ends on native state",async()=>{
  fx.ready=false; // Scope the pilot to new standalone rooms even with class rollout flags off.
  const hosted=await open();
  expect(fx.room?.standaloneNativeRealtime).toBe(true);
  expect((await restoreRoom()).status).toBe(200);
  expect(await daily()).toMatchObject({ok:true,role:"teacher"});
  fx.user=fx.student;
  expect((await restoreRoom()).status).toBe(403);
  expect((await readRuntime()).status).toBe(403);
  expect((await sendJoin("ZZZZZZ")).status).toBe(404);
  const joined=await sendJoin(hosted.joinCode);
  expect(joined.status).toBe(200);
  expect(await joined.json()).toMatchObject({role:"member",userId:fx.student,classId:null,standaloneNativeRealtime:true});
  // Fresh browser: no sessionStorage AND no member cookie. Durable admission is sufficient.
  const recovered=await restoreRoom();
  expect(recovered.status).toBe(200);
  expect(await recovered.json()).toMatchObject({role:"member",userId:fx.student});
  expect(await (await readRuntime()).json()).toMatchObject({nativeShellReady:true,snapshot:{stateVersion:1}});
  expect(await daily()).toMatchObject({ok:true,role:"student",userId:fx.student});
  fx.user=fx.outsider;
  expect((await restoreRoom()).status).toBe(403);expect((await readRuntime()).status).toBe(403);
  expect(await daily()).toMatchObject({ok:false,status:403});
  fx.user=fx.host;
  await finalizeVirtualClassroomSessionClose(fx.room!,fx.host);
  fx.user=fx.student;expect((await restoreRoom()).status).toBe(410);
  expect((await readRuntime()).status).toBe(410);expect(await daily()).toMatchObject({ok:false});
  expect(fx.closeDaily).toHaveBeenCalledOnce();
  expect(fx.legacy).not.toHaveBeenCalled();expect(fx.legacyAssert).not.toHaveBeenCalled();
  expect(fx.legacyEnd).not.toHaveBeenCalled();expect(fx.legacyDelete).not.toHaveBeenCalled();
});
it("denies revoked members from restoring, reading, video and rejoining even with the code",async()=>{
  const host=await open();fx.user=fx.student;expect((await sendJoin(host.joinCode)).status).toBe(200);
  expect(await revokeNativeStandaloneMember(host.sessionId,fx.host,fx.student)).toBe(true);
  expect((await restoreRoom()).status).toBe(403);expect((await readRuntime()).status).toBe(403);
  expect(await daily()).toMatchObject({ok:false});expect((await sendJoin(host.joinCode)).status).toBe(403);
  expect(fx.legacy).not.toHaveBeenCalled();
});
it("never falls back when native recovery is unavailable or rollout gates change",async()=>{
  const host=await open();fx.user=fx.student;expect((await sendJoin(host.joinCode)).status).toBe(200);
  fx.snapshot=null;
  expect((await restoreRoom()).status).toBe(503);expect((await readRuntime()).status).toBe(503);
  fx.ready=false;
  // Missing state fails closed independently of the general classroom flags.
  expect((await sendJoin(host.joinCode)).status).toBe(503);expect((await readRuntime()).status).toBe(503);
  fx.snapshot={status:"active",stateVersion:2};
  expect((await restoreRoom()).status).toBe(200);expect((await readRuntime()).status).toBe(200);
  expect(fx.legacy).not.toHaveBeenCalled();expect(fx.legacyAssert).not.toHaveBeenCalled();
});
it("refuses anonymous join and leaves legacy rooms unmodified when the pilot is off",async()=>{
  const host=await open();fx.user=null;expect((await sendJoin(host.joinCode)).status).toBe(401);
  expect((await restoreRoom()).status).toBe(403);
  vi.stubEnv("CLASSROOM_REALTIME_STANDALONE_NATIVE_PILOT","false");fx.user=fx.host;
  await expect(open()).rejects.toThrow("Native live classroom is not enabled");
  expect(fx.legacyAssert).not.toHaveBeenCalled();expect(fx.legacy).not.toHaveBeenCalled();
});
it("rejects stale join clients and expired membership; a fresh valid invite renews it",async()=>{
  const host=await open();fx.user=fx.student;
  const stale=await join(new Request("https://preview.test/api/virtual-classroom/join",{method:"POST",body:JSON.stringify({joinCode:host.joinCode})}));
  expect(stale.status).toBe(409);
  expect((await restoreRoom()).status).toBe(403);
  expect((await sendJoin(host.joinCode)).status).toBe(200);
  await db.exec("update classroom_standalone_memberships set joined_at=now()-interval '9 hours',expires_at=now()-interval '1 hour'");
  expect((await restoreRoom()).status).toBe(403);
  expect(await daily()).toMatchObject({ok:false,status:403});
  expect((await sendJoin(host.joinCode)).status).toBe(200);
  expect((await restoreRoom()).status).toBe(200);
});
