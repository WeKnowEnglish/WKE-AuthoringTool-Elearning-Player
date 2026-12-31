import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
const migration = (name: string) => readFileSync(new URL(`../../supabase/migrations/${name}`, import.meta.url), "utf8");

describe("parent quote lead extension", () => {
  it("preserves existing records, deduplication, and service-only privilege boundaries", async () => {
    const db = new PGlite();
    try {
      await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create table public.resource_download_leads(email text,created_at timestamptz);");
      await db.exec(migration("20261228140000_adult_contact_leads.sql"));
      await db.exec(migration("20261228150000_homepage_contact_interests.sql"));
      const oldInsert = "insert into public.adult_contact_leads(email,purpose,placement,environment,source_group,consent_version) values ($1,$2,$3,'qa','direct','one_time_adult_contact_v1')";
      await db.query(oldInsert, ["old@example.test","teacher_beta","homepage"]);
      await db.exec(migration("20261231150000_parent_quote_lead_details.sql"));
      expect((await db.query("select quote_class_format from public.adult_contact_leads")).rows).toEqual([{quote_class_format:null}]);
      const insert = `insert into public.adult_contact_leads(email,purpose,placement,environment,source_group,consent_version,quote_class_format,quote_lesson_minutes,quote_pack_vnd,quote_pack_lessons) values ($1,$2,$3,$4,'direct','one_time_adult_contact_v1',$5,$6,$7,$8)
        on conflict (email,purpose,environment) do update set quote_class_format=excluded.quote_class_format,quote_lesson_minutes=excluded.quote_lesson_minutes,quote_pack_vnd=excluded.quote_pack_vnd,quote_pack_lessons=excluded.quote_pack_lessons`;
      await db.exec("set role service_role");
      const values = ["parent@example.test","parent_classes","families","qa","small-group",50,1500000,8];
      await db.query(insert, values);
      await db.query(insert, [...values.slice(0,4),"individual",80,6400000,8]);
      await db.query(insert, [...values.slice(0,3),"preview",...values.slice(4)]);
      expect((await db.query("select environment,quote_pack_vnd::int as price from public.adult_contact_leads where email='parent@example.test' order by environment")).rows).toEqual([{environment:"preview",price:1500000},{environment:"qa",price:6400000}]);
      // A historical non-quote contact remains valid.
      await db.query(oldInsert, ["other@example.test","parent_classes","families"]);
      for (const invalid of [
        ["bad@example.test","teacher_beta","homepage","qa","individual",50,4000000,8],
        ["bad@example.test","parent_classes","families","qa","individual",40,4000000,8],
        ["bad@example.test","parent_classes","families","qa","individual",50,null,8],
        ["bad@example.test","parent_classes","families","qa","individual",50,4000000,4],
      ]) await expect(db.query(insert, invalid)).rejects.toThrow();
      await db.exec("reset role");
      for(const role of ["anon","authenticated"]) {
        await db.exec(`set role ${role}`);
        await expect(db.query("select * from public.adult_contact_leads")).rejects.toThrow();
        await expect(db.query(insert,values)).rejects.toThrow();
        await db.exec("reset role");
      }
    } finally { await db.close(); }
  }, 30000);
});
