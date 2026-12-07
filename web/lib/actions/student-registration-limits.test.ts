import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, afterAll, describe, expect, it } from "vitest";

describe("shared student signup quotas", () => {
  let db: PGlite;
  const hash = (n: number) => n.toString(16).padStart(24, "0");
  const consume = async (client: number, username: number) => {
    const result = await db.query<{ allowed: boolean }>(
      "select public.consume_student_registration_limits($1,$2) as allowed",
      [hash(client), hash(username)],
    );
    return result.rows[0].allowed;
  };
  beforeAll(async () => {
    db = new PGlite();
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
    await db.exec(readFileSync(resolve(process.cwd(), "supabase/migrations/20261207010000_student_registration_limits.sql"), "utf8"));
  }, 30000);
  afterAll(async () => { await db?.close(); });

  it("allows ten network attempts, then refuses further usernames", async () => {
    for (let n = 1; n <= 10; n++) expect(await consume(1, 100 + n)).toBe(true);
    expect(await consume(1, 111)).toBe(false);
  });

  it("shares the three-attempt username quota across networks", async () => {
    for (let n = 2; n <= 4; n++) expect(await consume(n, 200)).toBe(true);
    expect(await consume(5, 200)).toBe(false);
  });

  it("rejects raw identifiers", async () => {
    await expect(db.query("select public.consume_student_registration_limits('127.0.0.1','student')")).rejects.toThrow("Invalid registration limit key");
  });

  it("denies browser roles both quota writes and function execution", async () => {
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`set role ${role}`);
      try {
        await expect(consume(8, 800)).rejects.toThrow("permission denied");
        await expect(db.query("select * from public.student_registration_limits")).rejects.toThrow("permission denied");
      } finally { await db.exec("reset role"); }
    }
    await db.exec("set role service_role");
    try { expect(await consume(9, 900)).toBe(true); }
    finally { await db.exec("reset role"); }
  });

  it("cleans up expired buckets", async () => {
    await db.exec("insert into public.student_registration_limits values ('expired',1,now()-interval '1 hour')");
    await consume(10, 1000);
    expect((await db.query("select * from public.student_registration_limits where bucket_key='expired'")).rows).toHaveLength(0);
  });
});
