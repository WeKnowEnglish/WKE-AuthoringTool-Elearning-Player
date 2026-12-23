import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/virtual-classroom/[sessionId]/ink/route";
import { createClassroomInk } from "./ink";

const mocks = vi.hoisted(() => ({
  session: vi.fn(), reader: vi.fn(), snapshot: vi.fn(), update: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/virtual-classroom/server/session", () => ({ getVirtualClassroomSessionById: mocks.session }));
vi.mock("@/lib/virtual-classroom/server/runtime-access", () => ({ authorizeVirtualClassroomRuntimeReader: mocks.reader }));
vi.mock("@/lib/virtual-classroom/server/runtime-snapshot", () => ({
  getClassroomRuntimeSnapshot: mocks.snapshot, updateClassroomInk: mocks.update,
}));

const context = { params: Promise.resolve({ sessionId: "vcs_FIXTURE" }) };
const route = "https://preview.weknowenglish.online/api/virtual-classroom/vcs_FIXTURE/ink";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("APP_ORIGIN", "https://preview.weknowenglish.online");
  vi.stubEnv("NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT", "true");
  vi.stubEnv("NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA", "true");
  mocks.session.mockResolvedValue({ classId: "class-fixture", sessionKind: "extra" });
  mocks.snapshot.mockResolvedValue({ status: "active", stateVersion: 1, learnStudentPensEnabled: false });
});

afterEach(() => vi.unstubAllEnvs());

it("opens a blank shared board from a legacy snapshot for a currently admitted learner", async () => {
  mocks.reader.mockResolvedValue({ role: "member", userId: "fixture-student" });
  const response = await GET(new Request(route), context);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(await response.json()).toEqual({ ink: createClassroomInk(false), version: 1 });
});

it("protects participant boundaries before fetching drawings in every room kind", async () => {
  expect((await GET(new Request(route), context)).status).toBe(403);
  expect(mocks.snapshot).not.toHaveBeenCalled();
  mocks.session.mockResolvedValue({ classId: "class-fixture", sessionKind: "scheduled" });
  expect((await GET(new Request(route), context)).status).toBe(403);
  expect(mocks.snapshot).not.toHaveBeenCalled();
});

it.each([
  { classId: "class-fixture", sessionKind: "scheduled" },
  { classId: null, sessionKind: "extra" },
])("serves the same authorized board on production for $sessionKind rooms", async (session) => {
  vi.stubEnv("APP_ORIGIN", "https://weknowenglish.online");
  mocks.session.mockResolvedValue(session);
  mocks.reader.mockResolvedValue({ role: "member", userId: "fixture-student" });
  expect((await GET(new Request(route), context)).status).toBe(200);
});

it("honors the explicit renderer rollback before fetching drawing state", async () => {
  vi.stubEnv("NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA", "false");
  expect((await GET(new Request(route), context)).status).toBe(404);
  expect(mocks.snapshot).not.toHaveBeenCalled();
});

it("uses the server-authenticated role and identity for writes", async () => {
  mocks.reader.mockResolvedValue({ role: "member", userId: "fixture-student" });
  mocks.update.mockResolvedValue({ ok: false, status: 409, error: "You cannot draw here." });
  const response = await POST(new Request(route, {
    method: "POST",
    body: JSON.stringify({ action: "student_pens", enabled: true, role: "host", userId: "supplied" }),
  }), context);
  expect(response.status).toBe(409);
  expect(mocks.update).toHaveBeenCalledWith({
    role: "member", userId: "fixture-student", sessionId: "vcs_FIXTURE",
    command: { action: "student_pens", enabled: true },
  });
});
