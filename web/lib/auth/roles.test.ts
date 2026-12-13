import { describe, expect, it } from "vitest";
import {
  canHostLive,
  getTeacherTier,
  getAppRole,
  isAdmin,
  isCurriculumReviewer,
  isTeacher,
  isTeacherLight,
  isTeacherPlus,
  mustChangePassword,
} from "@/lib/auth/roles";

describe("isAdmin", () => {
  it("is false for ordinary teachers", () => {
    expect(
      isAdmin({
        email: "new.teacher@school.com",
        app_metadata: { role: "teacher" },
      }),
    ).toBe(false);
  });

  it("is true when app_metadata.admin is set", () => {
    expect(
      isAdmin({
        email: "new.teacher@school.com",
        app_metadata: { role: "teacher", admin: true },
      }),
    ).toBe(true);
  });

  it("is true for the bootstrap developer email even without admin flag", () => {
    expect(
      isAdmin({
        email: "bradydmyers@gmail.com",
        app_metadata: { role: "teacher" },
      }),
    ).toBe(true);
  });

  it("requires teacher role", () => {
    expect(
      isAdmin({
        email: "student@school.com",
        app_metadata: { role: "student", admin: true },
      }),
    ).toBe(false);
  });

  it("matches curriculum reviewer gate", () => {
    const teacher = { email: "x@y.com", app_metadata: { role: "teacher" as const } };
    expect(isTeacher(teacher)).toBe(true);
    expect(isCurriculumReviewer(teacher)).toBe(isAdmin(teacher));
  });
});

describe("teacher tier", () => {
  it("does not grant teacher or admin access from user-editable metadata", () => {
    const user = {
      email: "student@example.test",
      app_metadata: { role: "student" },
      user_metadata: { role: "teacher", admin: true, teacher_tier: "plus", teacher_access_status: "approved" },
    };
    expect(getAppRole(user)).toBe("student");
    expect(isTeacher(user)).toBe(false); expect(isAdmin(user)).toBe(false);
    expect(canHostLive(user)).toBe(false);
  });
  it("does not upgrade a Light teacher from user-editable metadata", () => {
    const user = {
      email: "teacher@example.test",
      app_metadata: { role: "teacher", teacher_access_status: "approved", teacher_tier: "light" },
      user_metadata: { teacher_tier: "plus", admin: true },
    };
    expect(getTeacherTier(user)).toBe("light");
    expect(canHostLive(user)).toBe(false); expect(isAdmin(user)).toBe(false);
  });
  it("does not approve a pending teacher from user-editable metadata", () => {
    const user = {
      email: "teacher@example.test",
      app_metadata: { role: "teacher", teacher_access_status: "pending", teacher_tier: "light" },
      user_metadata: { teacher_access_status: "approved", teacher_tier: "plus" },
    };
    expect(getAppRole(user)).toBeNull();
    expect(canHostLive(user)).toBe(false);
  });
  it("defaults unspecified tier to Light without granting live hosting", () => {
    const teacher = { email: "t@school.com", app_metadata: { role: "teacher" } };
    expect(getTeacherTier(teacher)).toBe("light");
    expect(isTeacherPlus(teacher)).toBe(false);
    expect(isTeacherLight(teacher)).toBe(true);
    expect(canHostLive(teacher)).toBe(false);
  });

  it.each(["pending", "suspended", "unexpected", ""])("denies %s accounts across teacher, admin and live capabilities", (status) => {
    const user = { email: "teacher@example.test", app_metadata: {
      role: "teacher", admin: true, teacher_tier: "plus", teacher_access_status: status,
    } };
    expect(getAppRole(user)).toBeNull();
    expect(isTeacher(user)).toBe(false);
    expect(isAdmin(user)).toBe(false);
    expect(getTeacherTier(user)).toBeNull();
    expect(canHostLive(user)).toBe(false);
  });

  it("requires an explicit Plus grant", () => {
    const user = { app_metadata: { role: "teacher", teacher_access_status: "approved", teacher_tier: "plus" } };
    expect(canHostLive(user)).toBe(true);
    expect(canHostLive({ app_metadata: { ...user.app_metadata, teacher_tier: "unknown" } })).toBe(false);
  });

  it("reads light tier and blocks live hosting", () => {
    const teacher = {
      email: "light@school.com",
      app_metadata: { role: "teacher", teacher_tier: "light" },
    };
    expect(getTeacherTier(teacher)).toBe("light");
    expect(isTeacherLight(teacher)).toBe(true);
    expect(canHostLive(teacher)).toBe(false);
  });

  it("returns null tier helpers for non-teachers", () => {
    const student = { email: "s@school.com", app_metadata: { role: "student" } };
    expect(getTeacherTier(student)).toBeNull();
    expect(canHostLive(student)).toBe(false);
    expect(mustChangePassword(student)).toBe(false);
  });

  it("reads must_change_password induction flag", () => {
    expect(
      mustChangePassword({
        email: "t@school.com",
        app_metadata: { role: "teacher", must_change_password: true },
      }),
    ).toBe(true);
    expect(
      mustChangePassword({
        email: "t@school.com",
        app_metadata: { role: "teacher", must_change_password: false },
      }),
    ).toBe(false);
  });
});
