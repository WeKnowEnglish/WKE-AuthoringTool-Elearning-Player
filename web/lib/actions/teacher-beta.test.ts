import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ signup: vi.fn(), rpc: vi.fn(), allow: vi.fn(), attribution: vi.fn(), origin: "http://localhost:3000" }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ origin: mocks.origin }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { signUp: mocks.signup }, rpc: mocks.rpc }) }));
vi.mock("@/lib/rate-limit/memory", () => ({ rateLimitAllow: mocks.allow }));
vi.mock("@/lib/traffic/read-attribution", () => ({ readTrafficAttribution: mocks.attribution }));
vi.mock("@/lib/traffic/record-conversion", () => ({ conversionContext: async () => null, recordConversion: async () => {} }));
import { signUpTeacherBeta } from "./teacher-beta";

const input = { fullName: "Test Teacher", email: "TEACHER@example.test", school: "Test School", reason: "Try vocabulary practice in my class", password: "a-strong-password" };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.origin = "http://localhost:3000";
  mocks.allow.mockReturnValue(true);
  mocks.attribution.mockResolvedValue(null);
  mocks.rpc.mockResolvedValue({ data: true, error: null });
  mocks.signup.mockResolvedValue({ data: { session: null }, error: null });
});
afterEach(() => vi.unstubAllEnvs());
describe("teacher beta signup", () => {
  it.each(["production", "preview"] as const)("stores a fixed %s template navigation marker", async site => {
    const origin = site === "preview" ? "https://preview.weknowenglish.online" : "https://weknowenglish.online";
    vi.stubEnv("NEXT_PUBLIC_APP_ORIGIN", origin);
    mocks.origin = "https://untrusted-header.example";
    await signUpTeacherBeta(input);
    expect(mocks.signup.mock.calls[0][0].options.data.teacher_signup_site).toBe(site);
    expect(mocks.signup.mock.calls[0][0].options.emailRedirectTo).toBe(origin + "/auth/callback?next=%2Fteacher%2Fbeta");
  });
  it("keeps campaign attribution as analytics context without granting roles", async () => {
    const attribution = { visitorId: "qa-visitor", landingPath: "/articles/no-prep-english-games", utmSource: "teacher_article", utmCampaign: "beta_launch" };
    mocks.attribution.mockResolvedValue(attribution);
    expect(await signUpTeacherBeta(input)).toEqual({ ok: true, signedIn: false });
    const metadata = mocks.signup.mock.calls[0]?.[0]?.options?.data;
    expect(metadata.signup_attribution).toEqual(attribution);
    expect(metadata).not.toHaveProperty("role");
    expect(metadata).not.toHaveProperty("teacher_tier");
  });
  it("requests email confirmation without sending trusted roles from the client", async () => {
    expect(await signUpTeacherBeta(input)).toEqual({ ok: true, signedIn: false });
    expect(mocks.signup).toHaveBeenCalledWith({
      email: "teacher@example.test", password: input.password,
      options: {
        emailRedirectTo: "http://localhost:3000/auth/callback?next=%2Fteacher%2Fbeta",
        data: { full_name: input.fullName, school: input.school, teacher_beta_signup: true, teacher_signup_destination: "/teacher/beta" },
      },
    });
  });
  it("preserves a known digital pack destination and rejects arbitrary paths", async () => {
    await signUpTeacherBeta(input, "/teacher/activity-builder/animals");
    expect(mocks.signup.mock.calls[0][0].options.emailRedirectTo).toBe("http://localhost:3000/auth/callback?next=%2Fteacher%2Factivity-builder%2Fanimals");
    expect(mocks.signup.mock.calls[0][0].options.data.teacher_signup_destination).toBe("/teacher/activity-builder/animals");
    await signUpTeacherBeta(input, "//site.example");
    expect(mocks.signup.mock.calls[1][0].options.emailRedirectTo).toBe("http://localhost:3000/auth/callback?next=%2Fteacher%2Fbeta");
    expect(mocks.signup.mock.calls[1][0].options.data.teacher_signup_destination).toBe("/teacher/beta");
  });
  it("signs up with name, email, and password without an access application", async () => {
    expect(await signUpTeacherBeta({ fullName: input.fullName, email: input.email, password: input.password })).toEqual({ ok: true, signedIn: false });
    expect(mocks.signup).toHaveBeenCalledWith(expect.objectContaining({ options: expect.objectContaining({ data: { full_name: input.fullName, school: "", teacher_beta_signup: true, teacher_signup_destination: "/teacher/beta" } }) }));
  });
  it("refuses signup until the policy migration is available", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "missing function" } });
    expect((await signUpTeacherBeta(input)).ok).toBe(false);
    expect(mocks.signup).not.toHaveBeenCalled();
  });
  it("treats a concealed existing email as a generic check-email result", async () => {
    mocks.signup.mockResolvedValue({ data: { user: { identities: [] }, session: null }, error: null });
    expect(await signUpTeacherBeta(input)).toEqual({ ok: true, signedIn: false });
  });
  it("reports provider or network failures without claiming success", async () => {
    mocks.signup.mockResolvedValueOnce({ data: null, error: { message: "provider failure" } });
    expect((await signUpTeacherBeta(input)).ok).toBe(false);
    mocks.signup.mockRejectedValueOnce(new Error("offline"));
    expect((await signUpTeacherBeta(input)).ok).toBe(false);
  });
  it("rejects malformed inputs, weak passwords, and the honeypot before contacting auth", async () => {
    for (const value of [null, {}, { ...input, fullName: 3 }, { ...input, password: "short" }, { ...input, website: "spam" }]) {
      expect((await signUpTeacherBeta(value as never)).ok).toBe(false);
    }
    expect(mocks.signup).not.toHaveBeenCalled();
  });
  it("rate limits account creation", async () => {
    mocks.allow.mockReturnValue(false);
    expect((await signUpTeacherBeta(input)).ok).toBe(false);
    expect(mocks.signup).not.toHaveBeenCalled();
  });
});
