import { pathToFileURL } from "node:url";
const { PGlite } = await import(pathToFileURL(process.env.WKE_BETA_PGLITE_MODULE).href);
import { readFile } from "node:fs/promises";
import { strict as assert } from "node:assert";
const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, raw_app_meta_data jsonb, raw_user_meta_data jsonb, email_confirmed_at timestamptz);
    create table public.resource_download_events(created_at timestamptz not null default now());
    insert into public.resource_download_events default values;
    create table public.studio_activities(id uuid primary key, teacher_id uuid);
    create table public.teacher_classes(id uuid primary key, teacher_id uuid);
  `);
  await db.exec(await readFile(new URL("../supabase/migrations/20261227090000_teacher_conversion_funnel.sql", import.meta.url),"utf8"));
  assert.equal((await db.query("select count(*)::int as n from public.resource_download_events where environment is null")).rows[0].n, 1);
  const visitor = "11111111-1111-4111-8111-111111111111";
  const teacher = "22222222-2222-4222-8222-222222222222";
  await db.query("insert into public.teacher_conversion_events(visitor_id,environment,event,landing_group,source_group,device_group) values ($1,'qa','signup_submitted','/','direct','desktop')",[visitor]);
  await db.query("insert into auth.users(id,raw_app_meta_data,raw_user_meta_data) values($1,$2,$3)",[teacher,JSON.stringify({role:"teacher",teacher_experience:"beta"}),JSON.stringify({teacher_beta_signup:true,signup_attribution:{visitorId:visitor},signup_conversion_environment:"qa"})]);
  await db.query("update auth.users set email_confirmed_at=now() where id=$1",[teacher]);
  await db.query("insert into public.studio_activities values(gen_random_uuid(),$1),(gen_random_uuid(),$1)",[teacher]);
  await db.query("insert into public.teacher_classes values(gen_random_uuid(),$1)",[teacher]);
  for (const stage of ["activity_preview","activity_play","download_unlock_viewed","download_unlock_submitted","download_unlock_succeeded","download_started","download_delivered"]) {
    await db.query("insert into public.teacher_conversion_events(visitor_id,environment,event,landing_group,source_group,device_group) values ($1,'qa',$2,'/','direct','desktop')",[visitor,stage]);
  }
  const result = (await db.query("select public.teacher_conversion_report('qa',30) as r")).rows[0].r;
  assert.equal(result.visitors,1);
  assert.deepEqual(result.transitions.find(t=>t.from_event==="download_started" && t.to_event==="download_delivered"), {from_event:"download_started",to_event:"download_delivered",started:1,reached:1});
  assert.deepEqual(result.transitions.find(t=>t.from_event==="signup_submitted" && t.to_event==="account_created"), {from_event:"signup_submitted",to_event:"account_created",started:1,reached:1});
  for (const event of ["signup_submitted","account_created","email_confirmed","first_activity_saved","first_class_created"]) assert.equal(result.events[event],1);
  assert.equal((await db.query("select public.teacher_conversion_report('production',30) as r")).rows[0].r.visitors,0);
  await db.exec("set role anon");
  await assert.rejects(()=>db.query("select * from public.teacher_conversion_events"));
  await assert.rejects(()=>db.query("select public.teacher_conversion_report('qa',30)"));
  console.log("Conversion SQL: milestone deduplication, QA isolation, aggregate report and anon access denied: PASS");
} finally { await db.close(); }
