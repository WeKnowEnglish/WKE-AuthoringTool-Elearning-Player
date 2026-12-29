import { describe, expect, it } from "vitest";
import { teacherAssignmentSignupHref, teacherEmailVerificationHref, teacherSignupDestination } from "./teacher-signup-destination";
import { COMMUNICATION_PACKS } from "@/lib/digital-packs/communication-catalog";
describe("teacher pack signup destination", () => {
  it("preserves public assignment paths for all communication packs", () => {
    for (const {teacherPath} of Object.values(COMMUNICATION_PACKS)) {
      const href = new URL(teacherAssignmentSignupHref(teacherPath), "https://weknowenglish.online");
      expect(href.searchParams.get("mode")).toBe("signup");
      expect(href.searchParams.get("portal")).toBe("teacher");
      expect(href.searchParams.get("next")).toBe(teacherPath);
    }
  });
  it("links to the code form with only the known pack destination", () => {
    expect(teacherEmailVerificationHref()).toBe("/auth/verify-email");
    expect(teacherEmailVerificationHref("https://outside.test?code=fixture")).toBe("/auth/verify-email");
    expect(teacherEmailVerificationHref("/teacher/activity-builder/animals")).toBe("/auth/verify-email?next=%2Fteacher%2Factivity-builder%2Fanimals");
  });
  it("rejects external or unexpected destinations", () => {
    for (const path of [null,"//evil.test","/teacher/admin","/teacher/activity-builder/animals?next=evil","/teacher/../admin","/\\evil.test"]) expect(teacherSignupDestination(path)).toBe("/teacher/beta");
  });
});
