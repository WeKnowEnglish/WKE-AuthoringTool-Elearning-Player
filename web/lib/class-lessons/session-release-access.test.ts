import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/virtual-classroom/[sessionId]/lesson/route";

const mocks = vi.hoisted(() => ({
  session: vi.fn(), host: vi.fn(), student: vi.fn(), member: vi.fn(),
  hostCookie: vi.fn(), release: vi.fn(), legacy: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "token" }) }) }));
vi.mock("next/server", () => ({ NextResponse: { json: (value: unknown, init?: ResponseInit) => Response.json(value, init) } }));
vi.mock("@/lib/virtual-classroom/session-cookie", () => ({
  VC_HOST_COOKIE: "host", VC_MEMBER_COOKIE: "member",
  decodeVcMemberToken: mocks.member, vcHostMatchesJoinCode: mocks.hostCookie,
}));
vi.mock("@/lib/virtual-classroom/server/session", () => ({
  getVirtualClassroomSessionById: mocks.session, setVirtualClassroomSessionLesson: vi.fn(),
}));
vi.mock("@/lib/virtual-classroom/server/access", () => ({ requireVirtualClassroomSessionHost: mocks.host }));
vi.mock("@/lib/whiteboard/product/access", () => ({ requireWhiteboardStudent: mocks.student }));
vi.mock("@/lib/data/class-lessons", () => ({ getClassLesson: mocks.legacy, getReadyClassLessonForClass: vi.fn() }));
vi.mock("@/lib/data/lesson-releases", () => ({ getLessonRelease: mocks.release }));

const activeNativeSession = {
  id: "session", classId: "class", classLessonId: "lesson", lessonReleaseId: "release",
  joinCode: "CODE", liveblocksRoomId: "session-room", classLinkedNativeRealtime: true,
  standaloneNativeRealtime: false, status: "active", endedAt: null, classPhase: "live",
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(activeNativeSession);
  mocks.hostCookie.mockReturnValue(true);
  mocks.host.mockResolvedValue({ userId: "teacher", displayName: "Teacher" });
  mocks.release.mockResolvedValue({ id: "release", snapshot: { lesson: { title: "Reviewed lesson", notes: "PRIVATE", steps: [] }, materials: {} } });
});
async function load() {
  return GET(new Request("https://example.test/lesson"), { params: Promise.resolve({ sessionId: "session" }) });
}
describe("private session release projection", () => {
  it("rejects a stale host cookie without owning teacher authentication", async () => {
    mocks.host.mockRejectedValue(new Error("Teacher login required"));
    const result = await load();
    expect(result.status).toBe(403);
    expect(mocks.release).not.toHaveBeenCalled();
    expect(mocks.legacy).not.toHaveBeenCalled();
  });
  it("returns no private lesson to an authenticated enrolled member", async () => {
    mocks.member.mockReturnValue({ sessionId: "session", joinCode: "CODE", roomId: "session-room", role: "member", userId: "student", displayName: "Student" });
    mocks.student.mockResolvedValue({ userId: "student", displayName: "Student" });
    mocks.host.mockRejectedValue(new Error("Teacher login required"));
    const result = await load();
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ lesson: null });
    expect(mocks.student).toHaveBeenCalledWith("class");
    expect(mocks.release).not.toHaveBeenCalled();
    expect(mocks.legacy).not.toHaveBeenCalled();
  });
  it("denies a valid member cookie for another current account", async () => {
    mocks.member.mockReturnValue({ sessionId: "session", joinCode: "CODE", roomId: "session-room", role: "member", userId: "different-member" });
    mocks.student.mockResolvedValue({ userId: "student" });
    expect((await load()).status).toBe(403);
    expect(mocks.release).not.toHaveBeenCalled();
  });
  it("returns the pinned release, never the mutable plan, to the owning teacher", async () => {
    const result = await load();
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ lessonReleaseId: "release", lesson: { title: "Reviewed lesson" } });
    expect(mocks.release).toHaveBeenCalledWith("release");
    expect(mocks.legacy).not.toHaveBeenCalled();
  });
  it("keeps an unpinned plan in an active native room, never substitutes it for a missing release", async () => {
    mocks.session.mockResolvedValueOnce({ ...activeNativeSession, lessonReleaseId: null });
    mocks.legacy.mockResolvedValue({ title: "Legacy plan" });
    expect(await (await load()).json()).toMatchObject({ lesson: { title: "Legacy plan" } });
    mocks.legacy.mockClear();
    mocks.release.mockResolvedValue(null);
    expect(await (await load()).json()).toMatchObject({ lesson: null });
    expect(mocks.legacy).not.toHaveBeenCalled();
  });
  it.each([
    { classLinkedNativeRealtime: false },
    { status: "ended", endedAt: "2026-12-28T12:00:00Z" },
  ])("denies historical or ended classroom access (%j)", async (overrides) => {
    mocks.session.mockResolvedValue({ ...activeNativeSession, ...overrides });
    expect((await load()).status).toBe(403);
    expect(mocks.host).not.toHaveBeenCalled();
    expect(mocks.release).not.toHaveBeenCalled();
    expect(mocks.legacy).not.toHaveBeenCalled();
  });
});
