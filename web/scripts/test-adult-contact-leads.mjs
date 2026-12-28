import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { strict as assert } from "node:assert";

const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create table public.resource_download_leads (
      id uuid primary key default gen_random_uuid(), email text not null, bundle_id text not null,
      source_page text not null, user_agent text, created_at timestamptz not null default now()
    );
    alter table public.resource_download_leads enable row level security;
    insert into public.resource_download_leads(email,bundle_id,source_page)
      values ('legacy@example.test','test','/resources');
  `);
  await db.exec(await readFile(new URL("../supabase/migrations/20261228140000_adult_contact_leads.sql", import.meta.url),"utf8"));
  const insert = `insert into public.adult_contact_leads(email,purpose,environment,placement,source_group,consent_version)
    values ($1,$2,$3,$4,'direct','one_time_adult_contact_v1')
    on conflict(email,purpose,environment) do update set consented_at=now(),placement=excluded.placement`;
  await db.exec("set role service_role");
  await db.query(insert,["teacher@example.test","teacher_beta","production","homepage"]);
  await db.query(insert,["teacher@example.test","teacher_beta","production","resource_unlock"]);
  await db.query(insert,["teacher@example.test","teacher_beta","qa","homepage"]);
  await db.query(insert,["teacher@example.test","parent_classes","production","families"]);
  assert.equal((await db.query("select count(*)::int as n from public.adult_contact_leads")).rows[0].n,3);
  assert.equal((await db.query("select placement from public.adult_contact_leads where purpose='teacher_beta' and environment='production'")).rows[0].placement,"resource_unlock");
  await assert.rejects(()=>db.query(insert,["kid@example.test","student","production","homepage"]));
  await assert.rejects(()=>db.query(insert,["Upper@example.test","teacher_beta","production","homepage"]));
  await assert.rejects(()=>db.query(insert,["bad@test","teacher_beta","production","homepage"]));
  await assert.rejects(()=>db.query(insert,["x@example.test","teacher_beta","production","families"]));
  await db.exec("insert into public.resource_download_leads(email,bundle_id,source_page,environment) values ('new@example.test','test','/resources','preview')");
  assert.equal((await db.query("select count(*)::int as n from public.resource_download_leads where environment is null")).rows[0].n,1);
  for (const role of ["anon","authenticated"]) {
    await db.exec(`reset role; set role ${role}`);
    await assert.rejects(()=>db.query("select * from public.adult_contact_leads"));
    await assert.rejects(()=>db.query("select * from public.resource_download_leads"));
    await assert.rejects(()=>db.query(insert,["blocked@example.test","teacher_beta","production","homepage"]));
    await assert.rejects(()=>db.exec("insert into public.resource_download_leads(email,bundle_id,source_page) values('x@example.test','x','/resources')"));
  }
  console.log("Adult-contact SQL: purpose validation, deduplication, environment isolation, historical preservation, service-only read/write, no anon/authenticated access: PASS");
} finally { await db.close(); }
