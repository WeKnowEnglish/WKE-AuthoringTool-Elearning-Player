import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BetaLiveSession } from "./types";

const fixture = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  writes: [] as { table: string; operation: string }[],
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/service-role-client", () => ({
  createServiceRoleSupabase: () => ({
    from(table: string) {
      if (!fixture.tables[table]) throw new Error("Unexpected table " + table);
      const filters: ((row: Record<string, unknown>) => boolean)[] = [];
      let operation = "select";
      let value: Record<string, unknown> = {};
      let one = false;
      const query = {
        select: () => query,
        eq: (key: string, expected: unknown) => { filters.push((row) => row[key] === expected); return query; },
        is: (key: string, expected: unknown) => { filters.push((row) => (row[key] ?? null) === expected); return query; },
        in: (key: string, values: unknown[]) => { filters.push((row) => values.includes(row[key])); return query; },
        gt: (key: string, expected: string) => { filters.push((row) => String(row[key]) > expected); return query; },
        maybeSingle: () => { one = true; return query; },
        insert: (record: Record<string, unknown>) => { operation = "insert"; value = record; return query; },
        update: (record: Record<string, unknown>) => { operation = "update"; value = record; return query; },
        then(resolve: (result: unknown) => unknown) {
          const rows = fixture.tables[table];
          if (operation === "insert") {
            if (rows.some((row) => row.id === value.id)) return Promise.resolve(resolve({data:null,error:{code:"23505"}}));
            fixture.writes.push({table,operation});
            rows.push({...value});
            return Promise.resolve(resolve({data:null,error:null}));
          }
          const found = rows.filter((row) => filters.every((filter) => filter(row)));
          if (operation === "update") {
            fixture.writes.push({table,operation});
            found.forEach((row) => Object.assign(row,value));
          }
          return Promise.resolve(resolve({data:one ? found[0] ?? null : found,error:null}));
        },
      };
      return query;
    },
  }),
}));
import {
  endBetaClassSession, getBetaClassInvitation, linkBetaClassSession, listBetaClasses,
} from "./class-sessions";

const teacher = "10000000-0000-4000-8000-000000000001";
const pupil = "20000000-0000-4000-8000-000000000001";
const classId = "40000000-0000-4000-8000-000000000001";
const id = "30000000-0000-4000-8000-000000000001";
const session = {id,teacher_id:teacher,invitation:"private-invitation",status:"active",
  expires_at:"2099-01-01T00:00:00.000Z"} as BetaLiveSession;

beforeEach(() => {
  fixture.writes = [];
  fixture.tables = {
    teacher_classes:[{id:classId,teacher_id:teacher,title:"Reading",archived_at:null}],
    class_enrollments:[{class_id:classId,student_id:pupil}],
    class_sessions:[],
    beta_live_sessions:[{...session}],
  };
});

describe("Beta uses the existing class session database", () => {
  it("links and resumes the existing Beta room without creating a provider room or second session", async () => {
    await linkBetaClassSession(session,classId,teacher);
    await linkBetaClassSession(session,classId,teacher);
    expect(fixture.tables.class_sessions).toHaveLength(1);
    expect(fixture.tables.class_sessions[0]).toMatchObject({
      id,class_id:classId,created_by:teacher,status:"active",join_code:null,liveblocks_room_id:null,
    });
    expect(fixture.writes).toEqual([{table:"class_sessions",operation:"insert"}]);
    expect(fixture.tables.beta_live_sessions).toEqual([{...session}]);
  });
  it("rejects another teacher, archived class and class changes on the same room", async () => {
    await expect(linkBetaClassSession(session,classId,pupil)).rejects.toThrow("host required");
    fixture.tables.teacher_classes[0].teacher_id = pupil;
    await expect(linkBetaClassSession(session,classId,teacher)).rejects.toThrow("your active classes");
    fixture.tables.teacher_classes[0].teacher_id = teacher;
    fixture.tables.teacher_classes[0].archived_at = "2026-01-01";
    await expect(linkBetaClassSession(session,classId,teacher)).rejects.toThrow("your active classes");
    fixture.tables.teacher_classes[0].archived_at = null;
    await linkBetaClassSession(session,classId,teacher);
    fixture.tables.teacher_classes.push({id:"other-class",teacher_id:teacher,title:"Other",archived_at:null});
    await expect(linkBetaClassSession(session,"other-class",teacher)).rejects.toThrow("switching classes");
  });
  it("uses current enrollment for website entry and the same invitation as the existing flow", async () => {
    await linkBetaClassSession(session,classId,teacher);
    expect(await getBetaClassInvitation(id,pupil)).toBe(session.invitation);
    expect(await getBetaClassInvitation(id,teacher)).toBe(session.invitation);
    fixture.tables.class_enrollments = [];
    await expect(getBetaClassInvitation(id,pupil)).rejects.toThrow("enrolled");
    expect(await getBetaClassInvitation("unlinked",pupil)).toBeNull();
    fixture.tables.teacher_classes[0].archived_at = "2026-01-01";
    await expect(getBetaClassInvitation(id,teacher)).rejects.toThrow("unavailable");
  });
  it("returns only the requested class's active Beta directory entry and hides End", async () => {
    await linkBetaClassSession(session,classId,teacher);
    expect(await listBetaClasses([classId])).toEqual([{class_id:classId,session_id:id,session_title:"Reading"}]);
    expect(await listBetaClasses(["other-class"])).toEqual([]);
    expect(await listBetaClasses([])).toEqual([]);
    await endBetaClassSession(id,teacher);
    expect(await listBetaClasses([classId])).toEqual([]);
    await expect(getBetaClassInvitation(id,pupil)).rejects.toThrow("ended");
  });
  it("preserves an active legacy classroom and handles expired Beta directory rows on retry", async () => {
    fixture.tables.class_sessions.push({id:"vcs_EXISTING",class_id:classId,status:"active",join_code:"ABC234"});
    await expect(linkBetaClassSession(session,classId,teacher)).rejects.toThrow("active classroom");
    expect(fixture.writes).toEqual([]);
    fixture.tables.class_sessions = [];
    await linkBetaClassSession(session,classId,teacher);
    fixture.tables.beta_live_sessions[0].expires_at = "2020-01-01T00:00:00.000Z";
    expect(await listBetaClasses([classId])).toEqual([]);
    const next = {...session,id:"30000000-0000-4000-8000-000000000002"};
    fixture.tables.beta_live_sessions.push(next);
    await linkBetaClassSession(next,classId,teacher);
    expect(fixture.tables.class_sessions[0].status).toBe("ended");
    expect(fixture.tables.class_sessions[1].id).toBe(next.id);
  });
});
