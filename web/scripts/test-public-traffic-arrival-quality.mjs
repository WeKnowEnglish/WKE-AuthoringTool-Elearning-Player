import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { strict as assert } from "node:assert";

const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create table public.traffic_arrivals (
      visitor_id text primary key, landing_path text not null,
      utm_campaign text, created_at timestamptz not null default now()
    );
    alter table public.traffic_arrivals enable row level security;
    revoke all on public.traffic_arrivals from public, anon, authenticated;
    grant select, insert on public.traffic_arrivals to service_role;
    insert into public.traffic_arrivals(visitor_id,landing_path,utm_campaign)
      values ('old','/parent/invitations/private-token','private@example.test');
  `);
  await db.exec(await readFile(new URL("../supabase/migrations/20261228130000_public_traffic_arrival_quality.sql", import.meta.url),"utf8"));
  await db.exec(`
    insert into public.traffic_arrivals(visitor_id,landing_path,utm_campaign,environment,traffic_kind,source_group)
      select 'prod-'||s, '/resources/animals','winter','production','browser_observed','facebook' from generate_series(1,1053) s;
    insert into public.traffic_arrivals(visitor_id,landing_path,utm_campaign,environment,traffic_kind,source_group)
      values
        ('qa','/resources/animals','winter','qa','browser_observed','facebook'),
        ('preview','/resources/animals','winter','preview','browser_observed','facebook'),
        ('bot','/resources/animals','winter','production','known_automation','google'),
        ('unknown-agent','/resources/animals','winter','production','unknown','direct'),
        ('unknown-host','/resources/animals','winter','unknown','browser_observed','direct');
    insert into public.traffic_arrivals(visitor_id,landing_path,utm_campaign,environment,traffic_kind,source_group,created_at)
      values ('aged-out','/resources/animals','winter','production','browser_observed','facebook',now()-interval '31 days');
  `);
  await assert.rejects(()=>db.exec("insert into public.traffic_arrivals(visitor_id,landing_path,environment) values ('bad','/','maybe')"));
  const getReport = async env => (await db.query("select public.public_traffic_arrival_report($1,30) as report",[env])).rows[0].report;
  await db.exec("set role service_role");
  const prod = await getReport("production");
  assert.equal(prod.total,1055);
  assert.equal(prod.browserObserved,1053);
  assert.equal(prod.knownAutomation,1);
  assert.equal(prod.unknownClient,1);
  assert.deepEqual(prod.bySource,[{label:"facebook",arrivals:1053}]);
  assert.deepEqual(prod.byLanding,[{label:"/resources/animals",arrivals:1053}]);
  assert.deepEqual(prod.byCampaign,[{label:"winter",arrivals:1053}]);
  assert.equal((await getReport("qa")).browserObserved,1);
  assert.equal((await getReport("preview")).browserObserved,1);
  assert.equal((await getReport("unknown")).browserObserved,1);
  const legacy=await getReport("legacy");
  assert.equal(legacy.total,1);
  assert.equal(legacy.browserObserved,0);
  assert.deepEqual(legacy.byLanding,[]);
  assert.deepEqual(legacy.byCampaign,[]);
  assert(!JSON.stringify(legacy).includes("private"));
  await db.exec("reset role; set role anon");
  await assert.rejects(()=>getReport("production"));
  await assert.rejects(()=>db.query("select * from public.traffic_arrivals"));
  console.log("Arrival SQL: exact counts beyond 1,000, date window, host and client separation, historical privacy, denied anonymous access: PASS");
} finally { await db.close(); }
