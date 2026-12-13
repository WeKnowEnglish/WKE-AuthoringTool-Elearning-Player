// Run from web: node scripts/test-teacher-beta-policy.mjs
// Temporary test runtime: npm install --prefix ../work/teacher-beta-validation --no-save --package-lock=false @electric-sql/pglite
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { PGlite } = await import(process.env.WKE_BETA_PGLITE_MODULE
  ? pathToFileURL(process.env.WKE_BETA_PGLITE_MODULE).href
  : new URL("../../work/teacher-beta-validation/node_modules/@electric-sql/pglite/dist/index.js", import.meta.url).href);

const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      'select nullif(current_setting(''test.uid'',true),'''')::uuid';
    create schema storage;
    create table storage.objects(id uuid primary key, bucket_id text, name text);
    create table public.teacher_classes(id uuid primary key, teacher_id uuid);
    create table public.class_enrollments(class_id uuid, student_id uuid);
    create table public.student_voice_submissions(id uuid primary key, student_user_id uuid, storage_path text);
    create table public.media_lexicon_match_queue(id uuid primary key, created_by uuid);
    do $$ declare t text; begin
      foreach t in array array['modules','lessons','lesson_screens','lesson_skills','courses','tags','module_tags','grammar_modules'] loop
        execute format('create table public.%I(id uuid primary key, value text)',t);
        execute format('alter table public.%I enable row level security',t);
        execute format('create policy inherited_teacher_access on public.%I for all to authenticated using (true) with check (true)',t);
        execute format('grant select,insert,update,delete on public.%I to authenticated',t);
      end loop;
    end $$;
    alter table public.student_voice_submissions enable row level security;
    create policy inherited_voice_access on public.student_voice_submissions for all to authenticated using (true) with check (true);
    alter table storage.objects enable row level security;
    create policy inherited_storage_access on storage.objects for select to authenticated using (true);
    grant usage on schema storage,auth to authenticated;
    grant select on storage.objects,public.student_voice_submissions,public.class_enrollments,public.teacher_classes to authenticated;
    create table auth.users (
      id uuid primary key, email text, email_confirmed_at timestamptz,
      raw_app_meta_data jsonb default '{}'::jsonb,
      raw_user_meta_data jsonb default '{}'::jsonb
    );
    create table public.admin_audit_log (
      actor_user_id uuid not null, action text not null, target_type text,
      target_id text, target_email text, metadata jsonb
    );
  `);
  // Include the ACTUAL existing lifecycle guard to catch trigger-order regressions.
  const lifecycle = await readFile(new URL("../supabase/migrations/159_teacher_account_lifecycle.sql", import.meta.url), "utf8");
  const start = lifecycle.indexOf("create function public.guard_teacher_access_metadata()");
  const end = lifecycle.indexOf("create function public.set_teacher_account_access", start);
  assert(start >= 0 && end > start);
  await db.exec(lifecycle.slice(start, end));
  await db.exec(await readFile(new URL("../supabase/migrations/20261025090000_teacher_beta_signup.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/20261203010000_teacher_beta_confirmation_persistence.sql", import.meta.url), "utf8"));

  async function signup(userMetadata, appMetadata = {}, confirmed = false) {
    const id = randomUUID();
    await db.query("insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data,email_confirmed_at) values ($1,$2,$3,$4,$5)",
      [id, id + "@example.test", JSON.stringify(userMetadata), JSON.stringify(appMetadata), confirmed ? new Date().toISOString() : null]);
    return id;
  }
  async function metadata(id) {
    return (await db.query("select raw_app_meta_data as metadata from auth.users where id=$1", [id])).rows[0].metadata;
  }
  async function confirm(id) {
    await db.query("update auth.users set email_confirmed_at=now() where id=$1", [id]);
  }
  const teacher = await signup({ teacher_beta_signup: true, role: "teacher", teacher_tier: "plus", admin: true });
  assert.equal((await metadata(teacher)).teacher_access_status, "pending");
  assert.equal((await metadata(teacher)).teacher_tier, "light");
  assert.equal((await metadata(teacher)).admin, undefined);
  assert.equal((await db.query("select count(*)::int as count from admin_audit_log")).rows[0].count, 0);
  await db.transaction(async (tx) => {
    const stale = (await tx.query("select raw_app_meta_data as metadata from auth.users where id=$1", [teacher])).rows[0].metadata;
    await tx.query("update auth.users set email_confirmed_at=now() where id=$1", [teacher]);
    // Match Auth's later save of the metadata it read before confirmation.
    await tx.query("update auth.users set raw_app_meta_data=$2 where id=$1", [teacher, JSON.stringify(stale)]);
  });
  assert.equal((await metadata(teacher)).teacher_access_status, "approved");
  assert.equal((await metadata(teacher)).teacher_beta_pending_verification, false);
  assert.equal((await metadata(teacher)).teacher_tier, "light");
  // The narrow stale-write allowance must expire at transaction end.
  await assert.rejects(db.query("update auth.users set raw_app_meta_data=raw_app_meta_data || '{\"teacher_access_status\":\"pending\",\"teacher_beta_pending_verification\":true}'::jsonb where id=$1", [teacher]), /audited teacher access/);
  await confirm(teacher);
  assert.equal((await db.query("select count(*)::int as count from admin_audit_log")).rows[0].count, 1);

  // Admin suspension is permanent until the audited admin operation restores it.
  await db.transaction(async (tx) => {
    await tx.query("select set_config('wke.teacher_access_target',$1,true)", [teacher]);
    await tx.query("update auth.users set raw_app_meta_data=raw_app_meta_data || '{\"teacher_access_status\":\"suspended\"}'::jsonb where id=$1", [teacher]);
  });
  await db.query("update auth.users set raw_user_meta_data='{\"teacher_beta_signup\":true,\"teacher_access_status\":\"approved\",\"teacher_tier\":\"plus\"}'::jsonb, email_confirmed_at=null where id=$1", [teacher]);
  await confirm(teacher);
  assert.equal((await metadata(teacher)).teacher_access_status, "suspended");
  await assert.rejects(db.query("update auth.users set raw_app_meta_data=raw_app_meta_data || '{\"teacher_access_status\":\"approved\"}'::jsonb where id=$1", [teacher]), /audited teacher access/);

  const student = await signup({ teacher_beta_signup: true }, { role: "student" });
  await confirm(student);
  assert.deepEqual(await metadata(student), { role: "student" });
  const parent = await signup({ display_name: "Parent" });
  await db.query("update auth.users set raw_user_meta_data='{\"teacher_beta_signup\":true}'::jsonb where id=$1", [parent]);
  await confirm(parent);
  assert.deepEqual(await metadata(parent), {});
  const pending = await signup({ teacher_beta_signup: true }, { role: "teacher", teacher_access_status: "pending" });
  await confirm(pending);
  assert.equal((await metadata(pending)).teacher_access_status, "pending");
  const plus = await signup({ teacher_beta_signup: true }, { role: "teacher", teacher_tier: "plus", teacher_access_status: "approved" }, true);
  assert.equal((await metadata(plus)).teacher_tier, "plus");
  const alreadyConfirmed = await signup({ teacher_beta_signup: true }, {}, true);
  assert.equal((await metadata(alreadyConfirmed)).teacher_access_status, "approved");
  assert.equal((await db.query("select count(*)::int as count from admin_audit_log")).rows[0].count, 2);

  assert.equal((await db.query("select has_function_privilege('anon','public.initialize_teacher_beta_signup()','execute') as allowed")).rows[0].allowed, false);
  assert.equal((await db.query("select has_function_privilege('authenticated','public.approve_verified_teacher_beta()','execute') as allowed")).rows[0].allowed, false);
  assert.equal((await db.query("select has_function_privilege('anon','public.teacher_beta_signup_ready()','execute') as allowed")).rows[0].allowed, true);
  // Execute real RLS as an authenticated role rather than the database owner.
  const moduleId = randomUUID(), ownStudent = randomUUID(), otherStudent = randomUUID(), classId = randomUUID();
  await db.query("insert into public.modules values ($1,'original')", [moduleId]);
  await db.query("insert into public.teacher_classes values ($1,$2)", [classId,alreadyConfirmed]);
  await db.query("insert into public.class_enrollments values ($1,$2)", [classId,ownStudent]);
  for (const [student,path] of [[ownStudent,"own-recording"],[otherStudent,"other-recording"]]) {
    await db.query("insert into public.student_voice_submissions values ($1,$2,$3)", [randomUUID(),student,path]);
    await db.query("insert into storage.objects values ($1,'voice_submissions',$2)", [randomUUID(),path]);
  }
  await db.transaction(async (tx) => {
    await tx.query("select set_config('test.uid',$1,true)",[alreadyConfirmed]);
    await tx.exec("set local role authenticated");
    assert.equal((await tx.query("select * from public.modules")).rows.length,1);
    assert.equal((await tx.query("update public.modules set value='tampered' where id=$1 returning id",[moduleId])).rows.length,0);
    assert.equal((await tx.query("delete from public.modules where id=$1 returning id",[moduleId])).rows.length,0);
    assert.deepEqual((await tx.query("select storage_path from public.student_voice_submissions")).rows,[{storage_path:"own-recording"}]);
    assert.deepEqual((await tx.query("select name from storage.objects")).rows,[{name:"own-recording"}]);
  });
  await db.transaction(async (tx) => {
    await tx.query("select set_config('test.uid',$1,true)",[plus]);
    await tx.exec("set local role authenticated");
    assert.equal((await tx.query("update public.modules set value='trusted edit' where id=$1 returning id",[moduleId])).rows.length,1);
    assert.equal((await tx.query("select name from storage.objects")).rows.length,2);
  });
  console.log("PASS: actual beta SQL migration and lifecycle guard; pending, confirmation, idempotency, suspension, metadata spoofing, existing roles, audit, and function grants.");
} catch (error) { console.error(error.message); process.exitCode = 1; } finally { await db.close(); }
