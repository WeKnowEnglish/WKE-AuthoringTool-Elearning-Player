// Exercise the actual migration and RLS in isolated Postgres. Never connects to the hosted project.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const runtime = process.argv[process.argv.indexOf("--runtime") + 1];
const { PGlite } = await import(
  pathToFileURL(
    require.resolve("@electric-sql/pglite", {
      paths: runtime ? [runtime] : [process.cwd()],
    }),
  ).href
);
const db = new PGlite();
const migration = (name) =>
  readFileSync(
    new URL(`../supabase/migrations/${name}`, import.meta.url),
    "utf8",
  );
const ids = {
  teacher: "00000000-0000-4000-8000-000000000001",
  peer: "00000000-0000-4000-8000-000000000002",
  ordinary: "00000000-0000-4000-8000-000000000003",
  admin: "00000000-0000-4000-8000-000000000004",
  suspended: "00000000-0000-4000-8000-000000000005",
  student: "00000000-0000-4000-8000-000000000006",
};
const scalar = async (sql, values = []) =>
  Object.values((await db.query(sql, values)).rows[0])[0];
async function asUser(id, jwt = {}) {
  await db.exec("reset role");
  await db.query(
    "select set_config('test.uid',$1,false),set_config('test.jwt',$2,false)",
    [id, JSON.stringify(jwt)],
  );
  await db.exec("set role authenticated");
}
async function owner() {
  await db.exec("reset role");
}
try {
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users(id uuid primary key,email text,raw_app_meta_data jsonb default '{}',raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt',true),''),'{}')::jsonb $$;
    create function public.is_teacher() returns boolean language sql stable security definer as $$ select exists(select 1 from auth.users where id=auth.uid() and raw_app_meta_data->>'role'='teacher') $$;
    grant usage on schema auth,public to authenticated;`);
  const foundation = migration("153_teacher_communications.sql");
  await db.exec(
    foundation.slice(
      foundation.indexOf("create table if not exists public.teacher_profiles"),
      foundation.indexOf("\ndo $$"),
    ),
  );
  const lifecycle = migration("159_teacher_account_lifecycle.sql");
  await db.exec(
    lifecycle.slice(
      lifecycle.indexOf("create or replace function public.is_teacher()"),
      lifecycle.indexOf("-- Owner-only policies"),
    ),
  );
  await db.exec(`create table public.wke_library_items(id uuid primary key default gen_random_uuid(),slug text unique,status text,source jsonb default '{}',created_by uuid);
    alter table public.wke_library_items enable row level security;
    grant select,insert,update,delete on public.wke_library_items to authenticated;
    create policy library_existing_read on public.wke_library_items for select to authenticated using (public.is_teacher() and (status='published' or created_by=auth.uid()));`);
  for (const [name, id] of Object.entries(ids)) {
    const metadata = {
      role: name === "student" ? "student" : "teacher",
      teacher_tier: name === "admin" ? "plus" : "light",
      teacher_access_status: name === "suspended" ? "suspended" : "approved",
      teacher_experience: ["teacher", "peer"].includes(name)
        ? "beta"
        : undefined,
      admin: ["admin", "suspended"].includes(name),
    };
    await db.query(
      "insert into auth.users(id,email,raw_app_meta_data) values($1,$2,$3)",
      [id, `${name}@example.test`, JSON.stringify(metadata)],
    );
    await db.query(
      "insert into public.teacher_profiles(user_id,display_name) values($1,$2)",
      [id, name],
    );
  }
  for (let i = 0; i < 4; i++)
    await db.query(
      "insert into public.wke_library_items(slug,status,created_by) values($1,'published',$2)",
      [`legacy-${i}`, ids.admin],
    );
  for (const topic of [
    "colours",
    "school",
    "family",
    "home",
    "animals",
    "toys",
    "routines",
    "hobbies",
  ])
    for (const stage of ["learn", "recognize", "listen", "apply"]) {
      await db.query(
        "insert into public.wke_library_items(slug,status,source,created_by) values($1,'pending',$2,$3)",
        [
          `collection-${topic}-${stage}-v1`,
          JSON.stringify({ via: "curated_collection" }),
          ids.admin,
        ],
      );
    }
  await db.query(
    "insert into public.wke_library_items(slug,status,created_by) values('private-peer-draft','pending',$1)",
    [ids.peer],
  );
  const policy = migration("20261205070000_beta_catalog_admin_support.sql");
  await db.exec(policy);
  assert.equal(
    await scalar(
      "select count(*)::int from public.wke_library_items where beta_available",
    ),
    32,
  );
  await asUser(ids.teacher);
  assert.equal(
    await scalar("select count(*)::int from public.wke_library_items"),
    36,
    "Beta reads all 36 pilot/catalog items, never another teacher's private submission",
  );
  assert.equal(
    await scalar(
      "select count(*)::int from public.teacher_profiles where user_id<>auth.uid()",
    ),
    1,
    "Teacher directory contains only the active administrator",
  );
  await assert.rejects(
    () => db.exec("update public.wke_library_items set beta_available=true"),
    /permission denied/i,
  );
  await assert.rejects(
    () =>
      db.query("select public.get_or_create_teacher_direct_conversation($1)", [
        ids.peer,
      ]),
    /administrators only/i,
  );
  await assert.rejects(
    () =>
      db.query("select public.get_or_create_teacher_direct_conversation($1)", [
        ids.suspended,
      ]),
    /administrators only/i,
  );
  const support = await scalar(
    "select public.get_or_create_teacher_direct_conversation($1)",
    [ids.admin],
  );
  assert.equal(
    await scalar(
      "select public.get_or_create_teacher_direct_conversation($1)",
      [ids.admin],
    ),
    support,
    "Opening support is idempotent",
  );
  await db.query(
    "insert into public.teacher_messages(conversation_id,sender_id,body) values($1,$2,'Teacher test message')",
    [support, ids.teacher],
  );
  await assert.rejects(
    () =>
      db.query(
        "insert into public.teacher_messages(conversation_id,sender_id,body) values($1,$2,'Forged sender')",
        [support, ids.admin],
      ),
    /row-level security/i,
  );
  await asUser(ids.peer);
  await assert.rejects(
    () =>
      db.query(
        "insert into public.teacher_messages(conversation_id,sender_id,body) values($1,$2,'Outsider')",
        [support, ids.peer],
      ),
    /row-level security/i,
  );
  await asUser(ids.admin);
  await db.query(
    "insert into public.teacher_messages(conversation_id,sender_id,body) values($1,$2,'Administrator test reply')",
    [support, ids.admin],
  );
  await asUser(ids.teacher);
  assert.equal(
    await scalar(
      "select count(*)::int from public.teacher_messages where conversation_id=$1",
      [support],
    ),
    2,
    "Teacher and administrator can exchange support messages",
  );
  await owner();
  const peerThread = await scalar(
    "insert into public.teacher_conversations(conversation_type,created_by,direct_pair_key) values('direct',$1,'legacy-peer-pair') returning id",
    [ids.teacher],
  );
  await db.query(
    "insert into public.teacher_conversation_members(conversation_id,user_id) values($1,$2),($1,$3)",
    [peerThread, ids.teacher, ids.peer],
  );
  await asUser(ids.teacher, { app_metadata: { admin: true } });
  await assert.rejects(
    () =>
      db.query("select public.get_or_create_teacher_direct_conversation($1)", [
        ids.peer,
      ]),
    /administrators only/i,
  );
  await assert.rejects(
    () =>
      db.query(
        "insert into public.teacher_messages(conversation_id,sender_id,body) values($1,$2,'Legacy bypass')",
        [peerThread, ids.teacher],
      ),
    /row-level security/i,
  );
  await asUser(ids.ordinary);
  assert.equal(
    await scalar("select count(*)::int from public.wke_library_items"),
    4,
    "Ordinary non-beta teachers retain published-only access",
  );
  await asUser(ids.student);
  assert.equal(
    await scalar("select count(*)::int from public.wke_library_items"),
    0,
  );
  await assert.rejects(
    () =>
      db.query("select public.get_or_create_teacher_direct_conversation($1)", [
        ids.admin,
      ]),
    /authentication required/i,
  );
  await owner();
  await db.query(
    'update auth.users set raw_app_meta_data=raw_app_meta_data||\'{"teacher_access_status":"suspended"}\' where id=$1',
    [ids.admin],
  );
  await asUser(ids.admin, {
    app_metadata: {
      admin: true,
      teacher_access_status: "approved",
      role: "teacher",
    },
  });
  await assert.rejects(
    () =>
      db.query(
        "insert into public.teacher_messages(conversation_id,sender_id,body) values($1,$2,'Stale suspended admin')",
        [support, ids.admin],
      ),
    /row-level security/i,
  );
  await asUser(ids.teacher);
  await assert.rejects(
    () =>
      db.query(
        "insert into public.teacher_messages(conversation_id,sender_id,body) values($1,$2,'Unavailable support')",
        [support, ids.teacher],
      ),
    /row-level security/i,
  );
  await owner();
  await db.query(
    'update auth.users set raw_app_meta_data=raw_app_meta_data||\'{"teacher_access_status":"approved","admin":false}\' where id=$1',
    [ids.admin],
  );
  await asUser(ids.admin, { app_metadata: { admin: true, role: "teacher" } });
  await assert.rejects(
    () =>
      db.query("select public.get_or_create_teacher_direct_conversation($1)", [
        ids.peer,
      ]),
    /administrators only/i,
  );
  await owner();
  await db.exec(policy);
  assert.equal(
    await scalar("select count(*)::int from public.teacher_messages"),
    2,
    "Policy changes and retries preserve history",
  );
  console.log(
    "PASS: beta catalog access; final publication remains separate; admin-only messaging directory/RPC/direct inserts; legacy-thread bypass; spoofed/stale roles; support replies; suspension; student isolation; idempotency and preserved history.",
  );
} finally {
  await db.close();
}
