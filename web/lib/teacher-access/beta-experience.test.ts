import { describe, expect, it } from "vitest";
import { getTeacherAccessProfile, isTeacherBeta } from "@/lib/auth/roles";
import { resolveLandingRedirectPath, resolvePostLoginPath } from "@/lib/auth/post-login-path";
import { classHubTabsForTier, parseClassHubTab } from "@/lib/teacher/class-hub-tabs";

describe("teacher beta experience", () => {
  const metadata = { role: "teacher", teacher_tier: "light", teacher_access_status: "approved", teacher_experience: "beta" };
  it("recognizes beta only from an approved Light account", () => {
    expect(isTeacherBeta({ app_metadata: metadata })).toBe(true);
    expect(isTeacherBeta({ app_metadata: { ...metadata, teacher_access_status: "suspended" } })).toBe(false);
    expect(isTeacherBeta({ app_metadata: { ...metadata, teacher_tier: "plus" } })).toBe(false);
    expect(isTeacherBeta({ app_metadata: { role: "student" } })).toBe(false);
    expect(getTeacherAccessProfile({ app_metadata: metadata })).toBe("beta");
    expect(getTeacherAccessProfile({ app_metadata: { ...metadata, teacher_experience: undefined } })).toBe("light");
    expect(getTeacherAccessProfile({ app_metadata: { ...metadata, teacher_tier: "plus" } })).toBe("plus");
  });
  it("opens the beta guide on sign-in while preserving valid deep links and password induction", () => {
    expect(resolvePostLoginPath({ role: "teacher", teacherBeta: true })).toBe("/teacher/beta");
    expect(resolvePostLoginPath({ role: "teacher", teacherBeta: true, next: "/teacher/classes/one" })).toBe("/teacher/classes/one");
    expect(resolvePostLoginPath({ role: "teacher", teacherBeta: true, mustChangePassword: true })).toBe("/teacher/set-password");
    expect(resolveLandingRedirectPath({ app_metadata: metadata })).toBe("/teacher/beta");
    expect(resolvePostLoginPath({ role: "teacher" })).toBe("/teacher/classes");
  });
  it("shows focused beta class sections without removing legacy Light tools", () => {
    expect(classHubTabsForTier("light", true)).toEqual(["lesson", "students", "settings"]);
    expect(parseClassHubTab("schedule", "light", true)).toBe("students");
    expect(parseClassHubTab("stream", "light", true)).toBe("students");
    expect(classHubTabsForTier("light")).toContain("schedule");
    expect(classHubTabsForTier("plus", true)).toContain("teach");
  });
});
