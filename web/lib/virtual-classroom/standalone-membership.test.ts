import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

const host = "10000000-0000-4000-8000-000000000001";
const member = "10000000-0000-4000-8000-000000000002";
const outsider = "10000000-0000-4000-8000-000000000003";
let db: PGlite;
const migrate = new URL("../../supabase/migrations/20261228100000_native_standalone_classroom_memberships.sql", import.meta.url);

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
      ended_at timestamptz,join_code text,created_by text);
    create table public.teacher_classes(id uuid primary key,teacher_id uuid);
    create table public.class_enrollments(class_id uuid,student_id uuid);
    grant select on public.class_sessions,public.teacher_classes,public.class_enrollments to authenticated;
  `);
  await db.exec(readFileSync(new URL("../../supabase/migrations/128_classroom_realtime_authorization.sql",import.meta.url),"utf8"));
  await db.exec(readFileSync(migrate,"utf8"));
}, 30000);
beforeEach(async () => {
  await db.exec("reset role; truncate public.classroom_standalone_memberships, public.class_sessions, public.teacher_classes, public.class_enrollments, auth.users, realtime.messages");
  await db.query("insert into auth.users values($1),($2),($3)", [host,member,outsider]);
  await db.query(`insert into class_sessions values
    ('vcs_ABC123',null,'active',null,'ABC123',$1,true),
    ('vcs_DEF456',null,'active',null,'DEF456',$1,false),
    ('vcs_GHI789',$2,'active',null,'GHI789',$1,false),
    ('vcs_JKL123',null,'ended',now(),'JKL123',$1,true)`, [host,member]);
  await db.query("insert into teacher_classes values($1,$2)",[member,host]);
  await db.query("insert into class_enrollments values($1,$2)",[member,outsider]);
  await db.exec("insert into realtime.messages values('broadcast','server'),('presence','presence')");
});
afterAll(async () => { await db.close(); });
async function admit(id="vcs_ABC123",code="ABC123",uid=member) {
  const r = await db.query<{allowed:boolean}>("select public.admit_standalone_classroom_member($1,$2,$3) as allowed",[id,code,uid]);
  return r.rows[0].allowed;
}
async function authorized(id="vcs_ABC123",uid=member) {
  const r = await db.query<{allowed:boolean}>("select public.has_standalone_classroom_member($1,$2) as allowed",[id,uid]);
  return r.rows[0].allowed;
}
async function asMember(uid=member,topic="classroom:vcs_ABC123") {
  await db.query("select set_config('test.uid',$1,false),set_config('test.topic',$2,false)",[uid,topic]);
  await db.exec("set role authenticated");
}
it("admits only an exact valid invite into a native active standalone room", async () => {
  expect(await admit("vcs_ABC123","WRONG")).toBe(false);
  expect(await admit("vcs_DEF456","DEF456")).toBe(false);
  expect(await admit("vcs_GHI789","GHI789")).toBe(false);
  expect(await admit("vcs_JKL123","JKL123")).toBe(false);
  expect(await admit("vcs_ABC123","ABC123",host)).toBe(false);
  expect(await admit()).toBe(true);
  expect(await admit()).toBe(true);
  expect(await authorized()).toBe(true);
  expect(await authorized("vcs_ABC123",outsider)).toBe(false);
});
it("revocation is host scoped and a reused code cannot restore revoked access", async () => {
  await admit();
  const call = async (uid:string) => (await db.query<{ok:boolean}>(
    "select public.revoke_standalone_classroom_member($1,$2,$3) as ok",["vcs_ABC123",uid,member])).rows[0].ok;
  expect(await call(outsider)).toBe(false);
  expect(await call(host)).toBe(true);
  expect(await authorized()).toBe(false);
  expect(await admit()).toBe(false);
});
it("denies expired or ended membership and protects immutable provider choice",async () => {
  await admit();
  await db.exec("update classroom_standalone_memberships set joined_at=now()-interval '9 hours',expires_at=now()-interval '1 hour'");
  expect(await authorized()).toBe(false);
  expect(await admit()).toBe(true);
  await db.exec("update class_sessions set status='ended',ended_at=now() where id='vcs_ABC123'");
  expect(await authorized()).toBe(false);
  await expect(db.exec("update class_sessions set standalone_native_realtime=true where id='vcs_DEF456'")).rejects.toThrow("fixed for the life");
  await expect(db.query("insert into class_sessions values('vcs_ZZZ999',$1,'active',null,'ZZZ999',$2,true)",[member,host])).rejects.toThrow("class_sessions_standalone_native_only");
});
it("denies self-admission, raw roster access, unrelated topic access and client state broadcasts", async () => {
  await admit();
  await asMember();
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(2);
  await db.exec("insert into realtime.messages values('presence','member status')");
  await expect(db.exec("insert into realtime.messages values('broadcast','fake server state')")).rejects.toThrow("row-level security");
  await expect(db.query("select public.admit_standalone_classroom_member($1,$2,$3)",["vcs_ABC123","ABC123",outsider])).rejects.toThrow("permission denied");
  await expect(db.exec("select * from classroom_standalone_memberships")).rejects.toThrow("permission denied");
  await asMember(outsider);
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(0);
  await asMember(member,"classroom:vcs_DEF456");
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(0);
  await asMember(member,"classroom:vcs_ABC123");
  await db.exec("reset role");
  await db.query("select public.revoke_standalone_classroom_member($1,$2,$3)",["vcs_ABC123",host,member]);
  await asMember();
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(0);
});
it("permits the service role to admit only known accounts; anonymous callers are denied", async () => {
  await db.exec("set role service_role");
  expect(await admit()).toBe(true);
  await db.exec("reset role; set role anon");
  await expect(db.query("select public.admit_standalone_classroom_member($1,$2,$3)",["vcs_ABC123","ABC123",outsider])).rejects.toThrow("permission denied");
});

it("preserves the previous enrolled class policy and standalone host access", async () => {
  await asMember(outsider,"classroom:vcs_GHI789");
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(2);
  await asMember(host,"classroom:vcs_DEF456");
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(2);
  await asMember(outsider,"classroom:vcs_DEF456");
  expect((await db.query("select payload from realtime.messages")).rows).toHaveLength(0);
});
