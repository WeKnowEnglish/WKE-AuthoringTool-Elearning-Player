import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
const owner = "10000000-0000-4000-8000-000000000001";
const learner = "10000000-0000-4000-8000-000000000002";
const outsider = "10000000-0000-4000-8000-000000000003";
const cid = "10000000-0000-4000-8000-000000000004";
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema realtime;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    create function realtime.topic() returns text language sql stable as
      $$ select current_setting('test.topic',true) $$;
    create table realtime.messages(extension text, payload text);
    alter table realtime.messages enable row level security;
    grant usage on schema auth,realtime to authenticated;
    grant select,insert on realtime.messages to authenticated;
    create table public.class_sessions(id text primary key,class_id uuid,status text,
      ended_at timestamptz,join_code text,created_by text,class_phase text);
    create table public.teacher_classes(id uuid primary key,teacher_id uuid);
    create table public.class_enrollments(class_id uuid,student_id uuid);
    alter table public.class_sessions enable row level security;
    grant select on public.class_sessions,public.teacher_classes,public.class_enrollments to authenticated;
    create policy test_class_session_read on public.class_sessions for select to authenticated using (
      created_by=auth.uid()::text or exists(select 1 from public.class_enrollments ce where ce.class_id=class_sessions.class_id and ce.student_id=auth.uid())
    );
  `);
  for (const filename of ["128_classroom_realtime_authorization.sql", "20261228100000_native_standalone_classroom_memberships.sql"]) {
    await db.exec(readFileSync(new URL("../../supabase/migrations/"+filename,import.meta.url),"utf8"));
  }
  await db.query("insert into class_sessions(id,class_id,status,join_code,created_by,class_phase) values ('vcs_OLD123',$1,'active','OLD123',$2,'live')",[cid,owner]);
  await db.exec(readFileSync(new URL("../../supabase/migrations/20261228120000_class_linked_native_provider.sql",import.meta.url),"utf8"));
  await db.query("insert into auth.users values($1),($2),($3)",[owner,learner,outsider]);
  await db.query("insert into teacher_classes values($1,$2)",[cid,owner]);
  await db.query("insert into class_enrollments values($1,$2)",[cid,learner]);
  await db.query("insert into class_sessions(id,class_id,status,join_code,created_by,class_phase,class_linked_native_realtime) values ('vcs_NEW123',$1,'active','NEW123',$2,'live',true),('vcs_PRE123',$1,'active','PRE123',$2,'prep',true)",[cid,owner]);
  await db.exec("insert into realtime.messages values('broadcast','state')");
},30000);
afterAll(async()=>{ await db.close(); });
async function access(uid:string, id:string) {
  await db.exec("reset role");
  await db.query("select set_config('test.uid',$1,false),set_config('test.topic',$2,false)",[uid,"classroom:"+id]);
  await db.exec("set role authenticated");
}
it("keeps pre-existing rows legacy and prevents changes or standalone misuse", async ()=>{
  expect((await db.query("select class_linked_native_realtime as native from class_sessions where id='vcs_OLD123'")).rows).toEqual([{native:false}]);
  await expect(db.exec("update class_sessions set class_linked_native_realtime=true where id='vcs_OLD123'")).rejects.toThrow("fixed for the life");
  await expect(db.query("insert into class_sessions(id,status,join_code,created_by,class_phase,class_linked_native_realtime) values ('vcs_BAD123','active','BAD123',$1,'live',true)",[owner])).rejects.toThrow("class_sessions_class_linked_native_only");
});
it("permits current enrolled members only, with receive and presence but no forged native broadcast",async()=>{
  for(const uid of [owner,learner]){
    await access(uid,"vcs_NEW123");
    expect((await db.query("select payload from realtime.messages")).rows.length).toBeGreaterThan(0);
    await db.exec("insert into realtime.messages values('presence','member')");
    await expect(db.exec("insert into realtime.messages values('broadcast','forged')")).rejects.toThrow("row-level security");
    await expect(db.exec("update class_sessions set class_linked_native_realtime=false where id='vcs_NEW123'")).rejects.toThrow("permission denied");
  }
  await access(outsider,"vcs_NEW123");
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(0);
  await expect(db.exec("insert into realtime.messages values('presence','outsider')")).rejects.toThrow("row-level security");
});
it("keeps the prep room teacher-only and old class shadow permissions unchanged",async()=>{
  await access(learner,"vcs_PRE123");
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(0);
  await expect(db.exec("insert into realtime.messages values('presence','early')")).rejects.toThrow("row-level security");
  await access(owner,"vcs_PRE123");
  expect((await db.query("select payload from realtime.messages")).rows.length).toBeGreaterThan(0);
  await access(learner,"vcs_OLD123");
  await db.exec("insert into realtime.messages values('broadcast','compatibility')");
  await db.exec("reset role; update class_sessions set status='ended',ended_at=now() where id='vcs_NEW123'");
  await access(learner,"vcs_NEW123");
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(0);
});
