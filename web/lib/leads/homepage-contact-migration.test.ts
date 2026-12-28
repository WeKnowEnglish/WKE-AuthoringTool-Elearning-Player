import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
const migration = (name: string) => readFileSync(new URL(`../../supabase/migrations/${name}`, import.meta.url), "utf8");

describe("homepage lead purpose migration", () => {
  it("retains rows and ACLs; checks each new purpose, placement and environment", async () => {
    const db = new PGlite();
    try {
      await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create table public.resource_download_leads(email text,created_at timestamptz);");
      await db.exec(migration("20261228140000_adult_contact_leads.sql"));
      const insert = (email:string,purpose:string,placement:string,environment="qa") => db.query(
        "insert into public.adult_contact_leads(email,purpose,placement,environment,source_group,consent_version) values ($1,$2,$3,$4,'direct','one_time_adult_contact_v1')",
        [email,purpose,placement,environment],
      );
      await insert("fixture@example.test","teacher_beta","resources");
      await insert("fixture@example.test","parent_classes","families");
      await db.exec(migration("20261228150000_homepage_contact_interests.sql"));
      expect((await db.query("select count(*)::int as n from public.adult_contact_leads")).rows[0]).toEqual({n:2});
      for(const purpose of ["free_resources","connect_students","learn_english"]) {
        await insert("fixture@example.test",purpose,"homepage");
        await expect(insert("fixture@example.test",purpose,"homepage")).rejects.toThrow();
        await expect(insert("other@example.test",purpose,"families")).rejects.toThrow();
        await expect(insert("other@example.test",purpose,"resource_unlock")).rejects.toThrow();
      }
      await expect(insert("fixture@example.test","free_resources","homepage","unknown")).rejects.toThrow();
      await insert("fixture@example.test","free_resources","homepage","preview");
      expect((await db.query("select environment,count(*)::int as n from public.adult_contact_leads group by environment order by environment")).rows).toEqual([{environment:"preview",n:1},{environment:"qa",n:5}]);
      await db.exec("set role service_role");
      await insert("service@example.test","learn_english","homepage");
      expect((await db.query("select count(*)::int as n from public.adult_contact_leads where email='service@example.test'")).rows[0]).toEqual({n:1});
      await db.exec("reset role");
      for(const role of ["anon","authenticated"]) {
        await db.exec(`set role ${role}`);
        await expect(db.query("select * from public.adult_contact_leads")).rejects.toThrow();
        await expect(insert("third@example.test","free_resources","homepage")).rejects.toThrow();
        await db.exec("reset role");
      }
    } finally { await db.close(); }
  }, 30000);
});
