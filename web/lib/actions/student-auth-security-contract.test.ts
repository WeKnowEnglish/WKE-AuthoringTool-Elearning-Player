import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const actionSource = readFileSync(
  resolve(process.cwd(), "lib/actions/student-auth.ts"),
  "utf8",
);
const registrationBody = actionSource.slice(
  actionSource.indexOf("export async function registerStudentAccount"),
  actionSource.indexOf("export async function updateStudentLearningBand"),
);

describe("student registration security contract", () => {
  it("fails closed before creating a service-role client", () => {
    const policyGate = registrationBody.indexOf("!isStudentSelfRegistrationEnabled()");
    const serviceRoleUse = registrationBody.indexOf("createServiceRoleSupabase()");
    expect(policyGate).toBeGreaterThanOrEqual(0);
    expect(serviceRoleUse).toBeGreaterThan(policyGate);
  });

  it("requires shared database rate limiting before account lookup or creation", () => {
    const rateLimitUse = registrationBody.indexOf('admin.rpc("consume_student_registration_limits"');
    const accountLookup = registrationBody.indexOf('.from("student_profiles")');
    const accountCreation = registrationBody.indexOf("admin.auth.admin.createUser(");
    expect(rateLimitUse).toBeGreaterThanOrEqual(0);
    expect(accountLookup).toBeGreaterThan(rateLimitUse);
    expect(accountCreation).toBeGreaterThan(rateLimitUse);
    expect(registrationBody).not.toContain("rateLimitAllowMemory");
  });

  it("does not expose raw network addresses or usernames in rate-limit keys", () => {
    expect(actionSource).toContain("opaqueRateLimitKey(address)");
    expect(registrationBody).toContain("opaqueRateLimitKey(normalized)");
  });
});
