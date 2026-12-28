import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import quiz from "@/content/pilots/games-mc-quiz/bakery-quick-check.json";
import { createClassHomework, assignStudioActivityAsHomework } from "./class-homework";

const mocks = vi.hoisted(() => ({ client: vi.fn(), load: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.client }));
vi.mock("@/lib/data/class-homework", () => ({ getClassHomework: mocks.load }));

function database() {
  const rows = new Map<string, Record<string, unknown>>();
  let teacher = "teacher-a";
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: teacher, app_metadata: { role: "teacher" } } } }) },
    from: (table: string) => {
      const filters: Record<string, unknown> = {};
      let row: Record<string, unknown>;
      const chain = {
        select: () => chain,
        eq: (key: string, value: unknown) => { filters[key] = value; return chain; },
        insert: (value: Record<string, unknown>) => { row = value; return chain; },
        maybeSingle: async () => ({ data: table === "teacher_classes" ? { id: "class", archived_at: null }
          : table === "studio_activities" ? { id: "activity", title: "Bakery", format: "multiple_choice", pack: quiz }
          : [...rows.values()].find(value => Object.entries(filters).every(([key, expected]) => value[key] === expected)) ?? null, error: null }),
        single: async () => {
          const id = String(row.id ?? crypto.randomUUID());
          if (rows.has(id)) return { data: null, error: { code: "23505", message: "duplicate key" } };
          rows.set(id, { ...row, id });
          return { data: { id }, error: null };
        },
      };
      return chain;
    },
  } as unknown as SupabaseClient;
  mocks.client.mockResolvedValue(client);
  mocks.load.mockImplementation(async (id: string) => {
    const row = rows.get(id);
    return row ? { id, classId: row.class_id, teacherId: row.teacher_id, title: row.title, status: row.status } : null;
  });
  return { rows, switchTeacher: (value: string) => { teacher = value; } };
}

describe("homework creation retries", () => {
  beforeEach(() => vi.clearAllMocks());
  for (const kind of ["class draft", "Activity Bank assignment"] as const) {
    const create = (extra = {}) => kind === "class draft"
      ? createClassHomework({ classId: "class", title: "Review", ...extra })
      : assignStudioActivityAsHomework({ classId: "class", activityId: "activity", title: "Review", status: "assigned", ...extra });
    it(`${kind}: a lost confirmation followed by retry must keep one row`, async () => {
      const db = database();
      const input = { creationKey: "bcb93dfa-a9b4-4774-a811-2b1b498147fd" };
      mocks.load.mockResolvedValueOnce(null);
      expect(await create(input)).toMatchObject({ ok: false });
      expect(await create(input)).toMatchObject({ ok: true });
      expect(db.rows.size).toBe(1);
    });
    it(`${kind}: simultaneous identical requests share one identity`, async () => {
      const db = database();
      const input = { creationKey: "bcb93dfa-a9b4-4774-a811-2b1b498147fd" };
      const results = await Promise.all([create(input), create(input)]);
      expect(results.every(result => result.ok)).toBe(true);
      expect(db.rows.size).toBe(1);
    });
    it(`${kind}: changed content cannot overwrite or falsely confirm the original request`, async () => {
      const db = database();
      const input = { creationKey: "bcb93dfa-a9b4-4774-a811-2b1b498147fd" };
      expect(await create(input)).toMatchObject({ ok: true });
      expect(await create({ ...input, title: "Changed" })).toMatchObject({ ok: false });
      expect(db.rows.size).toBe(1);
      expect([...db.rows.values()][0].title).toBe("Review");
    });
    it(`${kind}: keys are teacher scoped and unkeyed callers retain intentional new assignments`, async () => {
      const db = database();
      const input = { creationKey: "bcb93dfa-a9b4-4774-a811-2b1b498147fd" };
      await create(input);
      db.switchTeacher("teacher-b");
      await create(input);
      expect(db.rows.size).toBe(2);
      await create(); await create();
      expect(db.rows.size).toBe(4);
    });
    it(`${kind}: invalid retry keys cannot create a row`, async () => {
      const db = database();
      expect(await create({ creationKey: "bad" })).toMatchObject({ ok: false });
      expect(db.rows.size).toBe(0);
    });
  }
});
