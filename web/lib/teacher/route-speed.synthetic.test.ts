import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ createClient: vi.fn(), requestAuth: vi.fn(), activeRoom: vi.fn(), noStore: vi.fn() }));
vi.mock("next/cache", () => ({ unstable_noStore: mocks.noStore }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/auth/request-auth", () => ({ getRequestAuth: mocks.requestAuth }));
vi.mock("@/lib/virtual-classroom/server/session", () => ({ getActiveVirtualClassroomForClass: mocks.activeRoom }));
vi.mock("@/components/teacher/workspace/TeachingDesk", () => ({ TeachingDesk: () => null }));
vi.mock("@/components/teacher/workspace/TeacherWorkspaceUI", () => ({ TeacherPanel: () => null }));
vi.mock("@/components/teacher/workspace/ClassWorkflowIndex", () => ({ ClassWorkflowIndex: () => null }));
vi.mock("@/components/teacher/TeacherClassesHome", () => ({ TeacherClassesHome: () => null }));
vi.mock("@/components/teacher/TeacherClassesWorkspace", () => ({ TeacherClassesWorkspace: () => null }));
vi.mock("@/components/classroom-tools/TeacherToolsWorkspace", () => ({ TeacherToolsWorkspace: () => null }));
vi.mock("@/components/teacher/wke-library/WkeLibraryBrowse", () => ({ WkeLibraryBrowse: () => null }));
vi.mock("@/lib/data/teacher-space", () => ({ getMySpaceItemIdsByActivity: vi.fn(), getMyTeacherSpace: vi.fn(), listMyTeacherSpaceItems: vi.fn() }));
vi.mock("@/lib/data/studio-activities", () => ({ listMyStudioActivities: vi.fn() }));

import TeacherHomePage from "@/app/teacher/(secure)/page";
import TeacherClassesPage from "@/app/teacher/(secure)/classes/page";
import PlanPage from "@/app/teacher/(secure)/plan/page";
import ToolsPage from "@/app/teacher/(secure)/tools/page";
import LibraryPage from "@/app/teacher/(secure)/activity-builder/library/page";
import { listTeacherClasses } from "@/lib/data/teacher-classes";
import { listMeetingSlotsForTeacherClasses } from "@/lib/data/class-meeting-slots";
import { listClassLessonsWithStepsForClass } from "@/lib/data/class-lessons";

const before = process.env.WKE_TEACHER_SPEED_BASELINE === "1";
type FixtureUser = {id:string;app_metadata:{role:string;teacher_tier:string;teacher_access_status:string;teacher_experience?:string}};
const user: FixtureUser = { id: "teacher-demo", app_metadata: { role: "teacher", teacher_tier: "plus", teacher_access_status: "approved" } };
const classes = [
  { id: "active", teacher_id: user.id, title: "English explorers", join_code: "DEMO01", archived_at: null, class_kind: "regular" },
  { id: "archive", teacher_id: user.id, title: "Old class", join_code: "DEMO02", archived_at: "2026-12-20", class_kind: "regular" },
];
const lessons = [{ id: "lesson", class_id: "active", teacher_id: user.id, title: "At the market", status: "ready" }];
const steps = [{ id: "step", lesson_id: "lesson", position: 0, kind: "custom", title: "Role-play", phase: "custom", duration_minutes: 10, teacher_action: "Model", student_action: "Practise", config: {} }];
const markers: { name: string; type: "start" | "end"; at: number }[] = [];
let embeddedFailure: string | null = null;
let embeddedMalformed = false;
let verifiedUser: typeof user | null = user;
let auth: Promise<{ user: typeof user | null; supabase: typeof supabase }> | undefined;
let enrollments = 2;
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
async function record<T>(name: string, milliseconds: number, value: T): Promise<T> {
  markers.push({ name, type: "start", at: performance.now() });
  await delay(milliseconds);
  markers.push({ name, type: "end", at: performance.now() });
  return value;
}
function query(table: string) {
  let selected = "*";
  const builder = {
    select(fields: string) { selected = fields; return builder; },
    eq() { return builder; }, in() { return builder; }, neq() { return builder; }, order() { return builder; }, is() { return builder; }, or() { return builder; },
    limit() { return builder; }, not() { return builder; }, gte() { return builder; }, lte() { return builder; },
    then(resolve: (value: { data: unknown; error: unknown }) => unknown, reject: (reason: unknown) => unknown) {
      let data: unknown = [];
      let error: unknown = null;
      switch (table) {
        case "teacher_classes":
          if (selected.includes("class_enrollments(count)")) {
            if (embeddedFailure) error = { code: embeddedFailure, message: "synthetic embed unsupported" };
            data = classes.map((row) => ({ ...row, class_enrollments: embeddedMalformed ? null : [{ count: row.id === "active" ? enrollments : 0 }] }));
          } else data = selected === "id,title" ? classes.filter(row=>!row.archived_at).map(({id,title})=>({id,title})) : classes;
          break;
        case "class_enrollments": data = Array.from({ length: enrollments }, () => ({ class_id: "active" })); break;
        case "class_homework": data = [{ id: "hw", class_id: "active", title: "Vocabulary", status: "assigned" }]; break;
        case "class_homework_completions": data = [{ homework_id: "hw", student_id: "fixture-student" }]; break;
        case "class_lessons": data = lessons; break;
        case "class_lesson_steps": data = steps; break;
        case "curriculum_lesson_imports": data = [{ class_lesson_id: "lesson", provenance: { mapId: "course" } }]; break;
        case "class_meeting_slots": case "trial_occurrences": case "wke_library_items": data = []; break;
        default: throw new Error("Unexpected fixture table " + table);
      }
      const name = table === "class_homework" ? table + ":" + selected : table;
      const ms = table === "class_homework_completions" ? 120 : ["class_lesson_steps", "curriculum_lesson_imports"].includes(table) ? 65 : 35;
      return record(name, ms, { data, error }).then(resolve, reject);
    },
  };
  return builder;
}
const supabase = {
  auth: { async getUser() { return record("auth.getUser", 40, { data: { user: verifiedUser } }); } },
  from: vi.fn(query),
};
function resetRequest() { auth = undefined; markers.length = 0; }
beforeEach(() => {
  vi.clearAllMocks();
  embeddedFailure = null; embeddedMalformed = false; verifiedUser = user; enrollments = 2;
  resetRequest();
  mocks.createClient.mockResolvedValue(supabase);
  // A mocked request boundary mimics React server-render-local getRequestAuth.
  // Each reset starts a fresh auth promise; direct getUser calls still reach the mock API.
  mocks.requestAuth.mockImplementation(() => auth ??= supabase.auth.getUser().then(({ data }) => ({ user: data.user, supabase })));
  mocks.activeRoom.mockImplementation(() => record("live-room", 35, null));
});
function starts(name: string) { return markers.filter(marker => marker.name === name && marker.type === "start"); }
function ended(name: string) { return markers.find(marker => marker.name === name && marker.type === "end")!; }

async function deskPage(requested?: string) {
  // Execute the actual async data component, just as React does inside its Suspense boundary.
  const page = await TeacherHomePage({ searchParams: Promise.resolve({ classId: requested }) });
  const child = page.props.children;
  return (await child.type(child.props)).props;
}
async function measure<T>(label: string, run: () => Promise<T>): Promise<T> {
  resetRequest();
  const start = performance.now();
  // Existing secure layout must authenticate. The request-scoped auth mock is shared with loaders.
  await mocks.requestAuth();
  const result = await run();
  console.log(`synthetic route ${label}: ${Math.round(performance.now() - start)}ms, auth=${starts("auth.getUser").length}, queries=${markers.filter(m=>m.type==="start").length}`);
  return result;
}
describe("teacher route data critical path (synthetic 35–120ms reads; not hosted timings)", () => {
  it("loads actual Desk data without waiting for independent homework work before launch details", async () => {
    for (const requested of [undefined, "active", "archive", "unowned"]) {
      const props = await measure("Desk " + String(requested), () => deskPage(requested));
      expect(props.selectedId).toBe("active");
      expect(props.classes[0].enrollmentCount).toBe(2);
      expect(props.classes[0]).not.toHaveProperty("class_enrollments");
      expect(props.homework[0].responses).toBe(1);
      expect(props.readyLessons[0].courseProvenance).toEqual({ mapId: "course" });
      expect(starts("auth.getUser")).toHaveLength(before ? 3 : 1);
      expect(starts("teacher_classes")).toHaveLength(1);
      expect(starts("class_enrollments")).toHaveLength(before ? 1 : 0);
      const lessonStart = starts("class_lessons")[0]!.at;
      const completionEnd = ended("class_homework_completions").at;
      if (before) {
        expect(lessonStart).toBeGreaterThanOrEqual(completionEnd);
        expect(starts("curriculum_lesson_imports")[0]!.at).toBeGreaterThanOrEqual(ended("class_lesson_steps").at);
      } else {
        expect(lessonStart).toBeLessThan(completionEnd);
        expect(starts("curriculum_lesson_imports")[0]!.at).toBeLessThan(ended("class_lesson_steps").at);
      }
    }
  });
  it("loads actual Classes and Plan with fresh enrollment counts, Tools with only auth", async () => {
    const c = await measure("Classes", () => TeacherClassesPage({ searchParams: Promise.resolve({}) }));
    expect((c as Awaited<ReturnType<typeof TeacherClassesPage>>).props.classes[0].enrollmentCount).toBe(2);
    expect(starts("class_enrollments")).toHaveLength(before ? 1 : 0);
    enrollments = 3;
    const plan = await measure("Plan", () => PlanPage());
    expect((plan as Awaited<ReturnType<typeof PlanPage>>).props.classes[0].enrollmentCount).toBe(3);
    expect(starts("class_enrollments")).toHaveLength(before ? 1 : 0);
    const tool = await measure("Tools", () => ToolsPage());
    expect((tool as Awaited<ReturnType<typeof ToolsPage>>).props.liveHref).toBe("/teacher/virtual-classroom/host");
    expect(markers.filter(m=>m.type==="start")).toHaveLength(1);
  });
  it("library catalog, submissions and class choices already execute independently", async () => {
    const page = await measure("Library", () => LibraryPage({ searchParams: Promise.resolve({}) }));
    const props = (page as Awaited<ReturnType<typeof LibraryPage>>).props.children.props;
    expect(props.initialItems).toEqual([]);
    expect(props.initialSubmissions).toEqual([]);
    expect(props.classes).toEqual([{id:"active",title:"English explorers"}]);
    expect(starts("auth.getUser")).toHaveLength(1);
    expect(starts("wke_library_items")).toHaveLength(2);
    expect(starts("teacher_classes")).toHaveLength(1);
    expect(starts("teacher_classes")[0]!.at).toBeLessThan(ended("wke_library_items").at);
  });
  it("does not run roster, calendar or lesson reads without verified teacher authorization", async () => {
    for (const identity of [null, { ...user, app_metadata: {...user.app_metadata, role:"student"} }]) {
      verifiedUser = identity;
      for (const run of [() => listTeacherClasses(), () => listMeetingSlotsForTeacherClasses(["active"]), () => listClassLessonsWithStepsForClass("active")]) {
        resetRequest();
        await expect(run()).rejects.toThrow("Teacher authentication required.");
        expect(markers.filter(m=>m.type==="start").every(m=>m.name==="auth.getUser")).toBe(true);
      }
    }
  });
  it("Beta Desk keeps its restricted calendar and does not read Plus room or lesson data", async () => {
    verifiedUser = { ...user, app_metadata: { ...user.app_metadata, teacher_tier: "light", teacher_experience: "beta" } };
    const props = await measure("Beta Desk", () => deskPage("archive")) as Awaited<ReturnType<typeof deskPage>>;
    expect(props.beta).toBe(true);
    expect(props.canHost).toBe(false);
    expect(props.schedule).toBe("restricted");
    expect(props.selectedId).toBe("active");
    expect(props.activeSession).toBeNull();
    for (const name of ["class_meeting_slots", "trial_occurrences", "class_lessons", "live-room"]) expect(starts(name)).toHaveLength(0);
  });
  it("preserves old count reads only for unsupported/malformed embedded relation", async () => {
    if (before) return;
    for (const code of ["PGRST123", "PGRST200", "PGRST201"]) {
      resetRequest(); embeddedFailure = code;
      expect((await listTeacherClasses())[0]!.enrollmentCount).toBe(2);
      expect(starts("teacher_classes")).toHaveLength(2);
      expect(starts("class_enrollments")).toHaveLength(1);
    }
    embeddedFailure = null; embeddedMalformed = true; resetRequest();
    expect((await listTeacherClasses())[0]!.enrollmentCount).toBe(2);
    expect(starts("class_enrollments")).toHaveLength(1);
    embeddedMalformed = false; embeddedFailure = "42501"; resetRequest();
    await expect(listTeacherClasses()).rejects.toMatchObject({ code: "42501" });
    expect(starts("class_enrollments")).toHaveLength(0);
  });
});
