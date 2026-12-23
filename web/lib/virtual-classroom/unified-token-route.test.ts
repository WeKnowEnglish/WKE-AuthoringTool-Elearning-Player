import { afterEach, beforeEach, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({ session: vi.fn(), auth: vi.fn(), token: vi.fn() }));
vi.mock("@/lib/daily/session-room", () => ({ getVirtualClassroomSessionWithDaily: fake.session, getOrCreateDailyRoomForSession: vi.fn() }));
vi.mock("@/lib/daily/authorize-token", () => ({ authorizeDailyMeetingToken: fake.auth }));
vi.mock("@/lib/daily/tokens", () => ({ createDailyMeetingToken: fake.token }));
vi.mock("@/lib/daily/rate-limit", () => ({ allowDailyTokenRequest: async () => true }));
vi.mock("@/lib/env/daily-server", () => ({ isDailyEnabled: () => true }));
import { POST } from "@/app/api/virtual-classroom/[sessionId]/daily/token/route";
const context = { params: Promise.resolve({ sessionId: "vcs_FIXTURE" }) };
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("APP_ORIGIN", "https://weknowenglish.online");
  vi.stubEnv("NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT", "true");
  vi.stubEnv("NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA", "true");
  fake.auth.mockResolvedValue({ ok: true, userId: "synthetic", userName: "Synthetic", role: "teacher" });
  fake.token.mockResolvedValue({ token: "synthetic-token", roomName: "synthetic-room", roomUrl: "https://example.daily.co/synthetic" });
});
afterEach(() => vi.unstubAllEnvs());
it.each([
  { classId: "class-a", sessionKind: "scheduled" },
  { classId: "class-a", sessionKind: "extra" },
  { classId: null, sessionKind: "extra" },
])("selects the shared media after existing admission for $sessionKind / $classId", async (session) => {
  fake.session.mockResolvedValue({ ...session, status: "active", createdBy: "host", dailyRoomName: "synthetic-room", dailyRoomUrl: "https://example.daily.co/synthetic" });
  const response = await POST(new Request("https://weknowenglish.online/api/virtual-classroom/vcs_FIXTURE/daily/token", { method: "POST" }), context);
  expect(response.status).toBe(200);
  expect((await response.json()).customMedia.teacherId).toBe("host");
  expect(fake.auth).toHaveBeenCalledOnce(); expect(fake.token).toHaveBeenCalledOnce();
});
it("never changes the existing admission denial", async () => {
  fake.session.mockResolvedValue({ status: "active" });
  fake.auth.mockResolvedValue({ ok: false, message: "Not enrolled", code: "forbidden", status: 403 });
  expect((await POST(new Request("https://weknowenglish.online/api/test", { method: "POST" }), context)).status).toBe(403);
  expect(fake.token).not.toHaveBeenCalled();
});
