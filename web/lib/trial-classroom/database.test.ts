import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

const host="10000000-0000-4000-8000-000000000001";
const lease="20000000-0000-4000-8000-000000000001";
const other="20000000-0000-4000-8000-000000000002";
const sid="vcs_trial_11111111111111111111111111111111";
let db:PGlite;
const migration=(name:string)=>readFileSync(new URL(`../../supabase/migrations/${name}.sql`,import.meta.url),"utf8");
beforeAll(async()=>{
  db=new PGlite();
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
    create schema auth;create table auth.users(id uuid primary key);
    create table public.class_sessions(id text primary key,created_by text,title text,status text,
      join_code text,liveblocks_room_id text,class_phase text,session_kind text,class_id uuid,
      standalone_native_realtime boolean default false,class_linked_native_realtime boolean default false,
      ended_at timestamptz,daily_room_name text,daily_room_url text,daily_room_expires_at timestamptz);
    insert into auth.users values('${host}');
    alter table public.class_sessions enable row level security;
    grant select,insert,update on public.class_sessions to authenticated;
    create policy legacy_own_teacher_fixture on public.class_sessions for all to authenticated using(true) with check(true);
    create schema realtime; create table realtime.messages(id text primary key);
    create function realtime.topic() returns text language sql stable as $$select current_setting('request.realtime_topic',true)$$;
    alter table realtime.messages enable row level security;
    grant usage on schema realtime to authenticated;grant select,insert on realtime.messages to authenticated;
    create policy legacy_realtime_fixture on realtime.messages for all to authenticated using(true) with check(true);`);
  await db.exec(migration("127_class_session_runtime_snapshots"));
  await db.exec(migration("129_class_session_runtime_snapshot_advance"));
  await db.exec(migration("20261227010000_classroom_resources"));
  await db.exec(migration("20261228110000_classroom_resource_stable_slide_id"));
  await db.exec(migration("20261231230000_private_native_trials"));
},30000);
beforeEach(async()=>{
  await db.exec("reset role;truncate native_trial_events,native_trial_leases,classroom_resource_uses,classroom_resource_rooms,classroom_resources,native_trials,class_session_runtime_snapshots,class_sessions cascade");
  await create();
});
afterAll(async()=>{await db?.close();});
async function create(request=lease,session=sid){return (await db.query<{id:string}>("select create_native_trial('preview',$1,$2,$3,'invite',30,true,'{}') id",[session,host,request])).rows[0].id;}
async function admit(credential="browser",invitation="invite",id=lease){return (await db.query<{id:string|null}>("select admit_native_trial('preview',$1,$2,$3,$4,'synthetic@example.test') id",[sid,invitation,credential,id])).rows[0].id;}
async function transition(action:string,owner=host,hash="next"){return(await db.query<{ok:boolean}>("select transition_native_trial('preview',$1,$2,$3,$4) ok",[sid,owner,action,hash])).rows[0].ok;}

it("creates once per request without ending or modifying an existing normal room",async()=>{
  await db.exec("insert into class_sessions(id,status) values('vcs_NORMAL','active')");
  expect(await create()).toBe(sid);
  expect(await create(lease,"vcs_trial_22222222222222222222222222222222")).toBe(sid);
  expect((await db.query("select * from native_trials")).rows).toHaveLength(1);
  expect((await db.query("select status,trial_native from class_sessions where id='vcs_NORMAL'")).rows[0]).toMatchObject({status:"active",trial_native:false});
});
it("enforces single-seat uniqueness under competing queued admissions and reuses same browser",async()=>{
  const results=await Promise.all([admit(),admit("second","invite",other),admit()]);
  expect(results).toEqual([lease,null,lease]);
  expect((await db.query("select * from native_trial_leases")).rows).toHaveLength(1);
  expect((await db.query("select * from native_trial_events where event='admitted'")).rows).toHaveLength(1);
  expect((await db.query("select * from auth.users")).rows).toHaveLength(1);
});
it("rejects wrong, expired, ended and revoked invitations without consuming another seat",async()=>{
  expect(await admit("browser","wrong")).toBeNull();
  expect(await admit()).toBe(lease);
  await db.exec("update native_trial_leases set revoked_at=now()");
  expect(await admit()).toBeNull();
  await transition("end");
  expect(await admit("new","invite",other)).toBeNull();
  expect((await db.query("select state from native_trials")).rows[0]).toEqual({state:"ended"});
});
it("only host reissues; old credentials never reclaim the seat",async()=>{
  await admit();
  expect(await transition("reissue",other)).toBe(false);
  expect(await transition("reissue")).toBe(true);
  expect(await admit()).toBeNull();
  expect(await admit("new","next",other)).toBe(other);
  await expect(transition("reissue")).rejects.toThrow("Retry media cleanup first");
  expect((await db.query("select generation,cleanup_generation from native_trials")).rows[0]).toEqual({generation:2,cleanup_generation:1});
});
it("applies expiry before start, admission, or in-flight runtime writes",async()=>{
  await admit();
  await db.exec("update native_trials set expires_at=now()-interval '1 second'");
  expect(await admit()).toBeNull();
  expect((await db.query("select * from advance_native_trial_runtime_snapshot('preview',$1,1,'{}',$2)",[sid,host])).rows).toHaveLength(0);
  await transition("start");
  expect((await db.query("select state from native_trials")).rows[0]).toEqual({state:"expired"});
});
it("keeps provider cleanup pending through an in-flight token request and blocks reissue until release",async()=>{
  expect((await db.query("select claim_trial_media('preview',$1,1,false) ok",[sid])).rows[0]).toEqual({ok:true});
  await expect(transition("reissue")).rejects.toThrow("Video is connecting");
  await transition("end");
  expect((await db.query("select media_inflight,media_cleanup_pending from native_trials")).rows[0]).toEqual({media_inflight:1,media_cleanup_pending:true});
  expect((await db.query("select claim_trial_media('preview',$1,1,false) ok",[sid])).rows[0]).toEqual({ok:false});
  await db.query("select claim_trial_media('preview',$1,1,true)",[sid]);
  expect((await db.query("select media_inflight from native_trials")).rows[0]).toEqual({media_inflight:0});
});
it("rechecks the current lease for runtime writes and preserves normal CAS",async()=>{
  await admit();
  const write=async(actor=lease,version=1)=>(await db.query("select * from advance_native_trial_runtime_snapshot('preview',$1,$2,'{}',$3)",[sid,version,actor])).rows;
  expect(await write()).toHaveLength(0); // Still waiting.
  await transition("start");
  expect(await write(other)).toHaveLength(0);
  expect(await write()).toHaveLength(1);
  expect(await write()).toHaveLength(0); // stale version
  await transition("end");
  expect(await write(host,2)).toHaveLength(0);
  await db.exec("insert into class_sessions(id)values('vcs_NORMAL');insert into class_session_runtime_snapshots(session_id,state_version,snapshot_json,updated_by)values('vcs_NORMAL',1,'{}','normal')");
  expect((await db.query("select * from advance_class_session_runtime_snapshot('vcs_NORMAL',1,'{}','normal')")).rows).toHaveLength(1);
});
it("limits document answers to the selected ephemeral copy and rejects end races",async()=>{
  await admit();await transition("start");
  await db.query("insert into classroom_resources(id,teacher_id,kind,title,state,trial_session_id,trial_generation,trial_environment) values($1,$2,'document','Trial writing','AAA=',$3,1,'preview')",[other,host,sid]);
  const save=async()=>(await db.query("select * from save_trial_resource('preview',$1,$2,$3,0,'BBB=')",[sid,lease,other])).rows;
  expect(await save()).toHaveLength(0);
  await db.query("insert into classroom_resource_rooms(room_id,teacher_id,resource_id) values($1,$2,$3)",[sid,host,other]);
  expect(await save()).toHaveLength(1);
  await transition("end");
  expect((await db.query("select * from save_trial_resource('preview',$1,$2,$3,1,'CCC=')",[sid,lease,other])).rows).toHaveLength(0);
});
it("atomically gates trial resource navigation by host, revision, scope and lifecycle",async()=>{
  await db.query("insert into classroom_resources(id,teacher_id,kind,title,state,trial_session_id,trial_generation,trial_environment)values($1,$2,'document','Trial','AAA=',$3,1,'preview')",[other,host,sid]);
  const select=async(owner=host,revision=0)=>(await db.query<{room:unknown}>("select select_trial_resource('preview',$1,$2,1,$3,$4,0,null,0) room",[sid,owner,other,revision])).rows[0].room;
  expect(await select(other)).toBeNull();expect(await select()).toMatchObject({resource_id:other,revision:1});
  expect(await select()).toBeNull();await transition('end');expect(await select(host,1)).toBeNull();
});
it("cannot rebind a prior-family copy after reissue, including a stale authorized host request",async()=>{
  await admit(); await transition("start");
  await db.query("insert into classroom_resources(id,teacher_id,kind,title,state,trial_session_id,trial_generation,trial_environment) values($1,$2,'document','Prior family','AAA=',$3,1,'preview')",[other,host,sid]);
  const select=(generation:number,id:string)=>(db.query("select select_trial_resource('preview',$1,$2,$3,$4,0,0,null,0) room",[sid,host,generation,id]));
  expect((await select(1,other)).rows[0]).toMatchObject({room:{resource_id:other}});
  expect((await db.query("select * from save_trial_resource('preview',$1,$2,$3,0,'BBB=')",[sid,lease,other])).rows).toHaveLength(1);
  await transition("reissue");
  expect((await select(1,other)).rows[0]).toEqual({room:null});
  expect((await select(2,other)).rows[0]).toEqual({room:null});
  expect((await db.query("select * from save_trial_resource('preview',$1,$2,$3,1,'CCC=')",[sid,host,other])).rows).toHaveLength(0);
  await db.query("insert into classroom_resources(id,teacher_id,kind,title,state,trial_session_id,trial_generation,trial_environment) values($1,$2,'document','New family','AAA=',$3,2,'preview')",[lease,host,sid]);
  expect((await select(1,lease)).rows[0]).toEqual({room:null});
  expect((await select(2,lease)).rows[0]).toMatchObject({room:{resource_id:lease}});
});
it("denies raw data and RPC access to anon and authenticated callers",async()=>{
  for(const role of ["anon","authenticated"]) {
    for(const table of ["native_trials","native_trial_leases","native_trial_events","classroom_resources"]) {
      await expect(db.transaction(async tx=>{await tx.exec(`set local role ${role}`);await tx.query(`select * from ${table}`);})).rejects.toThrow("permission denied");
    }
    await expect(db.transaction(async tx=>{await tx.exec(`set local role ${role}`);await tx.query("select admit_native_trial('preview',$1,'invite','browser',$2,'synthetic@example.test')",[sid,lease]);})).rejects.toThrow("permission denied");
  }
});
it("isolates the same host and request ID across environment boundaries and hides browser trial rows",async()=>{
  const prod="vcs_trial_eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee";
  expect((await db.query("select create_native_trial('production',$1,$2,$3,'prod-invite',30,false,'{}') id",[prod,host,lease])).rows[0]).toMatchObject({id:prod});
  expect((await db.query("select admit_native_trial('production',$1,'invite','browser',$2,'synthetic@example.test') id",[sid,lease])).rows[0]).toEqual({id:null});
  expect((await db.query("select transition_native_trial('production',$1,$2,'end') ok",[sid,host])).rows[0]).toEqual({ok:false});
  expect((await db.query("select claim_trial_media('production',$1,1,false) ok",[sid])).rows[0]).toEqual({ok:false});
  expect((await db.query("select * from advance_native_trial_runtime_snapshot('production',$1,1,'{}',$2)",[sid,host])).rows).toHaveLength(0);
  expect((await db.query("select * from advance_class_session_runtime_snapshot($1,1,'{}',$2)",[sid,host])).rows).toHaveLength(0);
  await db.query("insert into classroom_resources(id,teacher_id,kind,title,state,trial_session_id,trial_generation,trial_environment) values($1,$2,'document','Private','AAA=',$3,1,'preview')",[other,host,sid]);
  expect((await db.query("select select_trial_resource('production',$1,$2,1,$3,0,0,null,0) room",[sid,host,other])).rows[0]).toEqual({room:null});
  expect((await db.query("select * from save_trial_resource('production',$1,$2,$3,0,'BBB=')",[sid,host,other])).rows).toHaveLength(0);
  await expect(db.query("update native_trials set environment='production' where session_id=$1",[sid])).rejects.toThrow("Fixed trial environment");
  await expect(db.query("update classroom_resources set trial_environment='production' where id=$1",[other])).rejects.toThrow("Fixed trial resource scope");
  await expect(db.query("update class_sessions set trial_environment='production' where id=$1",[sid])).rejects.toThrow("Fixed trial provider");
  await db.exec("insert into class_sessions(id) values('vcs_NORMAL')");
  const visible=await db.transaction(async tx=>{await tx.exec("set local role authenticated");return (await tx.query("select id from class_sessions")).rows;});
  expect(visible).toEqual([{id:"vcs_NORMAL"}]);
  const cross=await db.transaction(async tx=>{await tx.exec("set local role authenticated");return (await tx.query("update class_sessions set status='ended' where id=$1 returning id",[sid])).rows;});
  expect(cross).toEqual([]);
  await expect(db.transaction(async tx=>{await tx.exec("set local role authenticated; set local request.realtime_topic='classroom:vcs_trial_11111111111111111111111111111111'");await tx.exec("insert into realtime.messages values('private')");})).rejects.toThrow();
  await db.transaction(async tx=>{await tx.exec("set local role authenticated; set local request.realtime_topic='classroom:vcs_NORMAL'");await tx.exec("insert into realtime.messages values('normal')");});
});
it("locks discriminator, cleans answers at 24h and unverified email at 30d",async()=>{
  await admit();
  await expect(db.exec("update class_sessions set trial_native=false")).rejects.toThrow("Fixed trial provider");
  await transition("end");
  await db.exec("update native_trials set ended_at=now()-interval '2 days'; update native_trial_leases set admitted_at=now()-interval '31 days',followup_note='Synthetic note';select cleanup_native_trials('preview')");
  expect((await db.query("select parent_email,followup_note from native_trial_leases")).rows[0]).toEqual({parent_email:null,followup_note:null});
  expect((await db.query("select * from class_session_runtime_snapshots")).rows).toHaveLength(0);
});
