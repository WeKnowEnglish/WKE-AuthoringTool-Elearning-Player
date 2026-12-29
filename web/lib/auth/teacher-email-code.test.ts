import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as route from "@/app/auth/verify-email/submit/route";

const mocks = vi.hoisted(() => ({ verify: vi.fn(), create: vi.fn(), rate: vi.fn(), env: vi.fn(), origin: vi.fn() }));
vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.create }));
vi.mock("@/lib/auth/auth-email-redirect", () => ({ authEmailRedirectOrigin: mocks.origin }));
vi.mock("@/lib/env/supabase-server", () => ({ getSupabaseServerEnv: mocks.env }));
vi.mock("@/lib/rate-limit/memory", () => ({ rateLimitAllow: mocks.rate }));

const origin = "https://preview.example.invalid";
const approved = {
  id: "synthetic-teacher",
  email_confirmed_at: "2026-10-01T00:00:00Z",
  app_metadata: { role: "teacher", teacher_access_status: "approved", teacher_tier: "light", teacher_experience: "beta" },
  user_metadata: { teacher_signup_destination: "/teacher/activity-builder/animals", signup_attribution: { visitorId: "original-synthetic" } },
};
const success = (user = approved) => ({ data: { user, session: { user } }, error: null });
function request(fields: Record<string,string> = { email: "TEACHER@example.invalid", code: "012345" }, headers: HeadersInit = {}) {
  return new NextRequest("http://0.0.0.0:3000/auth/verify-email/submit", {
    method: "POST", headers: { origin, "sec-fetch-site": "same-origin", ...headers },
    body: new URLSearchParams(fields),
  });
}
const destination = (response: Response) => new URL(response.headers.get("location")!);
function expectPrivate(response: Response) {
  expect(response.status).toBe(303);
  expect(destination(response).origin).toBe(origin);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  expect(response.headers.get("location")).not.toMatch(/012345|teacher@example|provider-detail/i);
}
function expectRejected(response: Response, error = "invalid") {
  expectPrivate(response);
  expect(destination(response).pathname).toBe("/auth/verify-email");
  expect(destination(response).searchParams.get("error")).toBe(error);
  expect(response.headers.get("set-cookie")).toBeNull();
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.origin.mockReturnValue(origin);
  mocks.env.mockReturnValue({ url: "https://fixture.invalid", anonKey: "not-a-real-key" });
  mocks.rate.mockReturnValue(true);
  mocks.verify.mockResolvedValue(success());
  mocks.create.mockImplementation((_url, _key, options) => ({
    auth: { verifyOtp: async (input: unknown) => {
      const result = await mocks.verify(input);
      if (result.data?.session) options.cookies.setAll([{ name: "sb-fixture-auth-token", value: "fixture-session", options: { path: "/", httpOnly: true, sameSite: "lax" } }]);
      return result;
    }},
  }));
});

describe("teacher email-code submission", () => {
  it("only exposes the intentional POST handler, not an email-scanner GET", () => {
    expect(route).not.toHaveProperty("GET");
  });
  it.each(["012345", "01234567"])("signs in a verified beta teacher with supported code length from a fresh browser: %s", async code => {
    const response = await route.POST(request({ email: "TEACHER@example.invalid", code }));
    expect(mocks.origin).toHaveBeenCalledWith(); // never trust the internal request listener
    expect(mocks.verify).toHaveBeenCalledWith({ email: "teacher@example.invalid", token: code, type: "email" });
    expectPrivate(response);
    expect(destination(response).pathname).toBe("/teacher/activity-builder/animals");
    expect(response.headers.get("set-cookie")).toContain("fixture-session");
    expect(mocks.create.mock.calls[0][2].cookies.getAll()).toEqual([]);
  });
  it("accepts a same-origin native form POST with opaque no-referrer origin", async () => {
    const response = await route.POST(request(undefined, { origin: "null", "sec-fetch-site": "same-origin" }));
    expect(destination(response).pathname).toBe("/teacher/activity-builder/animals");
  });
  it.each([
    { origin: "https://different.invalid", "sec-fetch-site": "cross-site" },
    { origin: "null", "sec-fetch-site": "same-site" },
    { origin: "null", "sec-fetch-site": "" },
    { origin: "https://different.invalid", "sec-fetch-site": "same-origin" },
  ])("rejects non-same-origin submissions before provider verification", async headers => {
    expectRejected(await route.POST(request(undefined, headers)));
    expect(mocks.verify).not.toHaveBeenCalled();
  });
  it.each([
    { email: "malformed", code: "012345" },
    { email: "teacher@example.invalid", code: "12345" },
    { email: "teacher@example.invalid", code: "abc123" },
    { email: "teacher@example.invalid", code: "1234567" },
    { email: "teacher@example.invalid", code: "123456789" },
    { email: "teacher@example.invalid", code: "0123456x" },
    { email: "teacher@example.invalid", code: "0123 567" },
  ])("rejects malformed inputs without consulting the provider", async fields => {
    expectRejected(await route.POST(request(fields)));
    expect(mocks.verify).not.toHaveBeenCalled();
  });
  it("lets the original signup browser confirm despite a PKCE verifier cookie", async () => {
    const response = await route.POST(request(undefined, { cookie: "sb-fixture-auth-token-code-verifier=synthetic-pkce" }));
    expect(destination(response).pathname).toBe("/teacher/activity-builder/animals");
  });
  it("refuses replacing an existing session", async () => {
    expectRejected(await route.POST(request(undefined, { cookie: "sb-fixture-auth-token=fixture-existing" })), "session");
    expectRejected(await route.POST(request(undefined, { cookie: "sb-fixture-auth-token.0=fixture-existing" })), "session");
    expect(mocks.verify).not.toHaveBeenCalled();
  });
  it("limits provider verification attempts and handles an unavailable provider", async () => {
    mocks.rate.mockReturnValueOnce(false);
    expectRejected(await route.POST(request()));
    mocks.env.mockReturnValueOnce({ url: "", anonKey: "" });
    expectRejected(await route.POST(request()), "unavailable");
    expect(mocks.verify).not.toHaveBeenCalled();
  });
  it.each(["invalid code fixture provider-detail", "expired code fixture provider-detail", "already used fixture provider-detail"])("handles provider rejection uniformly: %s", async message => {
    mocks.verify.mockResolvedValue({ data: { user: null, session: null }, error: { message } });
    expectRejected(await route.POST(request({ email: "teacher@example.invalid", code: "012345", next: "/teacher/activity-builder/school-things" })));
  });
  it("lets an invalid attempt be corrected without consuming the valid code", async () => {
    mocks.verify.mockResolvedValueOnce({ data: { session: null, user: null }, error: { message: "invalid" } });
    expectRejected(await route.POST(request()));
    expect(destination(await route.POST(request())).pathname).toBe("/teacher/activity-builder/animals");
  });
  it("does not expose provider exception text", async () => {
    mocks.verify.mockRejectedValue(new Error("provider-detail: 012345 teacher@example.invalid"));
    expectRejected(await route.POST(request()), "unavailable");
  });
  it.each([
    { ...approved, app_metadata: { role: "student", teacher_access_status: "approved", teacher_tier: "light", teacher_experience: "beta" } },
    { ...approved, app_metadata: { role: "teacher", teacher_access_status: "suspended", teacher_tier: "light", teacher_experience: "beta" } },
    { ...approved, app_metadata: { role: "teacher", teacher_access_status: "pending", teacher_tier: "light", teacher_experience: "beta" } },
    { ...approved, app_metadata: { ...approved.app_metadata, teacher_experience: "legacy" } },
    { ...approved, app_metadata: { ...approved.app_metadata, must_change_password: true } },
    { ...approved, email_confirmed_at: "" },
  ])("does not issue cookies for unapproved or unrelated accounts", async user => {
    mocks.verify.mockResolvedValue(success(user));
    expectRejected(await route.POST(request()));
  });
  it("fails closed without a session even when a user is returned", async () => {
    mocks.verify.mockResolvedValue({ data: { user: approved, session: null }, error: null });
    expectRejected(await route.POST(request()));
  });
  it("falls back to beta for an unsafe stored destination", async () => {
    mocks.verify.mockResolvedValue(success({ ...approved, user_metadata: { ...approved.user_metadata, teacher_signup_destination: "//outside.invalid" } }));
    const response = await route.POST(request({ email: "teacher@example.invalid", code: "012345", next: "/teacher/admin" }));
    expect(destination(response).pathname).toBe("/teacher/beta");
  });
  it("preserves the form's safe destination when a pre-rollout signup has no navigation metadata", async () => {
    mocks.verify.mockResolvedValue({ data: { user: { ...approved, user_metadata: {} }, session: {} }, error: null });
    const response = await route.POST(request({ email: "teacher@example.invalid", code: "012345", next: "/teacher/activity-builder/hobbies" }));
    expect(destination(response).pathname).toBe("/teacher/activity-builder/hobbies");
  });
});
