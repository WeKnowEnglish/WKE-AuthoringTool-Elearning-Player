import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

let db: PGlite;
const betaId = "10000000-0000-4000-8000-000000000001";
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated;
    create table class_sessions(id text primary key,class_id text,status text);
    create table beta_live_sessions(id uuid primary key,status text,expires_at timestamptz);`);
  await db.exec(readFileSync(new URL("../../supabase/migrations/20261224020000_unified_classroom_admission.sql", import.meta.url), "utf8"));
}, 30000);
beforeEach(async () => { await db.exec("truncate class_sessions,beta_live_sessions"); });
afterAll(async () => { await db.close(); });

it("rejects a second engine's active directory row and allows another class", async () => {
  await db.query("insert into class_sessions values($1,'class-a','active')", [betaId]);
  await expect(db.exec("insert into class_sessions values('vcs_TEST','class-a','active')")).rejects.toThrow("already has an active");
  await db.exec("insert into class_sessions values('vcs_OTHER','class-b','active')");
});
it("rejects Beta linking while the full classroom is active", async () => {
  await db.exec("insert into class_sessions values('vcs_TEST','class-a','active')");
  await expect(db.query("insert into class_sessions values($1,'class-a','active')", [betaId])).rejects.toThrow("already has an active");
});
it("requires the actual Beta runtime to end before its directory record", async () => {
  await db.query("insert into beta_live_sessions values($1,'active',now()+interval '1 hour')", [betaId]);
  await db.query("insert into class_sessions values($1,'class-a','active')", [betaId]);
  await expect(db.exec("update class_sessions set status='ended' where class_id='class-a'")).rejects.toThrow("End the active classroom");
  await db.exec("update beta_live_sessions set status='ended'");
  await db.exec("update class_sessions set status='ended' where class_id='class-a'");
  await db.exec("insert into class_sessions values('vcs_NEW','class-a','active')");
});
it("allows expiry cleanup and leaves standalone eligibility unchanged", async () => {
  await db.query("insert into beta_live_sessions values($1,'active',now()-interval '1 hour')", [betaId]);
  await db.query("insert into class_sessions values($1,'class-a','active')", [betaId]);
  await db.exec("update class_sessions set status='ended'; insert into class_sessions values('vcs_ONE',null,'active'),('vcs_TWO',null,'active')");
});
