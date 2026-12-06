import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

describe("durable account history", () => {
  let db: PGlite;
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
  const actions = async (n: number) => (await db.query<{ action: string }>("select action from public.admin_audit_log where target_id=$1 order by created_at,id",[id(n)])).rows.map(r=>r.action);
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key,email text,raw_app_meta_data jsonb default '{}',raw_user_meta_data jsonb default '{}',created_at timestamptz default now(),email_confirmed_at timestamptz,last_sign_in_at timestamptz);
      create table public.teacher_classes(id uuid primary key,title text,teacher_id uuid);
      create table public.student_profiles(user_id uuid,display_name text,username text);
      create table public.class_enrollments(class_id uuid,student_id uuid,primary key(class_id,student_id));`);
    await db.exec(readFileSync(resolve(process.cwd(),"supabase/migrations/154_admin_audit_log.sql"),"utf8"));
    await db.query("insert into auth.users(id,email,raw_app_meta_data,created_at) values ($1,'historic@example.test','{\"role\":\"teacher\"}','2026-01-01T00:00:00Z')",[id(1)]);
    await db.exec(readFileSync(resolve(process.cwd(),"supabase/migrations/20261207020000_account_history.sql"),"utf8"));
  },30000);
  afterAll(async()=>{await db?.close();});
  it("backfills original creation times without inventing logins",async()=>{
    expect(await actions(1)).toEqual(["account.created"]);
    const r=await db.query<{ metadata: { source: string }; created_at: Date }>("select metadata,created_at from public.admin_audit_log where target_id=$1",[id(1)]);
    expect(r.rows[0].metadata.source).toBe("account_backfill");
    expect(new Date(r.rows[0].created_at).toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });
  it("records signups, confirmation and first login once without copying secrets",async()=>{
    await db.query("insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data) values ($1,'teacher@example.test','{\"role\":\"teacher\"}','{\"full_name\":\"Teacher QA\",\"password\":\"DO-NOT-LOG\"}')",[id(2)]);
    await db.query("update auth.users set email_confirmed_at=now(),last_sign_in_at=now() where id=$1",[id(2)]);
    await db.query("update auth.users set last_sign_in_at=now()+interval '1 hour' where id=$1",[id(2)]);
    expect((await actions(2)).sort()).toEqual(["account.created","account.email_confirmed","account.first_login"]);
    const r=await db.query("select metadata from public.admin_audit_log where target_id=$1",[id(2)]);
    expect(JSON.stringify(r.rows)).not.toContain("DO-NOT-LOG");
  });
  it("captures legacy invitations that receive their teacher role after insertion",async()=>{
    await db.query("insert into auth.users(id,email) values ($1,'invited@example.test')",[id(3)]);
    await db.query("update auth.users set raw_app_meta_data='{\"role\":\"teacher\"}' where id=$1",[id(3)]);
    await db.query("update auth.users set raw_app_meta_data=raw_app_meta_data||'{\"teacher_tier\":\"light\"}' where id=$1",[id(3)]);
    expect(await actions(3)).toEqual(["account.created"]);
  });
  it("uses trusted roles, hides synthetic student email and records one class join",async()=>{
    await db.query("insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data) values ($1,'child@students.wke.internal','{\"role\":\"student\"}','{\"username\":\"child\"}'),($2,'other@example.test','{}','{\"role\":\"teacher\"}')",[id(4),id(5)]);
    expect(await actions(5)).toEqual([]);
    await db.query("insert into public.teacher_classes values ($1,'QA class',$2)",[id(6),id(2)]);
    await db.query("insert into public.class_enrollments values ($1,$2) on conflict do nothing",[id(6),id(4)]);
    await db.query("insert into public.class_enrollments values ($1,$2) on conflict do nothing",[id(6),id(4)]);
    expect((await actions(4)).sort()).toEqual(["account.created","student.class_joined"]);
    const r=await db.query<{target_email: string|null}>("select target_email from public.admin_audit_log where target_id=$1",[id(4)]);
    expect(r.rows.every(row=>row.target_email===null)).toBe(true);
  });
  it("keeps the log inaccessible to browser roles",async()=>{
    for(const role of ["anon","authenticated"]){
      await db.exec(`set role ${role}`);
      try { await expect(db.query("select * from public.admin_audit_log")).rejects.toThrow("permission denied"); }
      finally { await db.exec("reset role"); }
    }
  });
});
