import { PGlite } from "@electric-sql/pglite";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { insertHomeworkOnce } from "./creation";

// A local PostgreSQL fixture checks actual uniqueness/concurrent insert behavior.
// This is deliberately not a substitute for Supabase RLS or hosted auth testing.
const db = new PGlite();
beforeAll(async () => {
  await db.exec(`create table class_homework (
    id uuid primary key, teacher_id text not null, class_id text not null,
    title text not null, instructions text, due_at timestamptz, status text not null,
    payload jsonb not null, assigned_at timestamptz, updated_at timestamptz
  )`);
});
afterAll(async () => { await db.close(); });
beforeEach(async () => { await db.exec("truncate class_homework"); });

const client = {
  from: () => {
    let row: Record<string, unknown>;
    const filters: Array<[string, unknown]> = [];
    const chain = {
      insert: (input: Record<string, unknown>) => { row = input; return chain; },
      select: () => chain,
      eq: (key: string, value: unknown) => { filters.push([key, value]); return chain; },
      single: async () => {
        try {
          const keys = Object.keys(row);
          const result = await db.query<{ id: string }>(`insert into class_homework (${keys.join(",")})
            values (${keys.map((_, index) => "$" + (index + 1)).join(",")}) returning id`, Object.values(row));
          return { data: result.rows[0], error: null };
        } catch (error) { return { data: null, error }; }
      },
      maybeSingle: async () => {
        const result = await db.query(`select * from class_homework where ${filters.map(([key], index) => key + "=$" + (index + 1)).join(" and ")}`, filters.map(([, value]) => value));
        return { data: result.rows[0] ?? null, error: null };
      },
    };
    return chain;
  },
} as unknown as SupabaseClient;

describe("homework retry identity with a local PostgreSQL primary key", () => {
  const key = "83b75116-a9b4-4774-a811-2b1b498147fd";
  const row = { teacher_id: "teacher", class_id: "class", title: "Recall vocabulary",
    instructions: "Recall before checking", status: "assigned", due_at: null,
    payload: { type: "studio_activity", activityId: "activity", frozenAt: "2026-12-28T00:00:00Z" } };
  it("returns the same authoritative identity for concurrent insert retries", async () => {
    const results = await Promise.all([insertHomeworkOnce(client, row, key), insertHomeworkOnce(client, row, key)]);
    expect(results.every(result => result.error === null)).toBe(true);
    expect(results[0].data?.id).toBe(results[1].data?.id);
    expect((await db.query("select * from class_homework")).rows).toHaveLength(1);
  });
  it("recovers a lost acknowledgement despite a new freeze time and refuses changed content", async () => {
    await insertHomeworkOnce(client, row, key);
    const retry = await insertHomeworkOnce(client, { ...row, payload: { ...row.payload, frozenAt: "2026-12-29T00:00:00Z" } }, key);
    expect(retry.error).toBeNull();
    expect((await insertHomeworkOnce(client, { ...row, title: "Changed by stale tab" }, key)).error).not.toBeNull();
    expect((await db.query<{ title: string }>("select title from class_homework")).rows).toEqual([{ title: row.title }]);
  });
  it("cannot recover another class's row or overwrite it using the same retry key", async () => {
    await insertHomeworkOnce(client, row, key);
    expect((await insertHomeworkOnce(client, { ...row, class_id: "other-class" }, key)).data).toBeNull();
    expect((await db.query("select * from class_homework")).rows).toHaveLength(1);
  });
});
