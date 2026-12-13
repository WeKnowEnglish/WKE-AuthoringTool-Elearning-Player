import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  gate: vi.fn(),
  findUser: vi.fn(),
  rpc: vi.fn(),
  createUser: vi.fn(),
  deleteUser: vi.fn(),
  insert: vi.fn(),
  upsert: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/admin/admin-context", () => ({
  requireAdminContext: mocks.gate,
  findAuthUserByEmail: mocks.findUser,
}));
import { createTeacherBetaTestAccount } from "./teacher-beta-test-account";
const input = { fullName: "Beta Test", email: "TEST@example.test", password: "separate-test-password" };
const service = {
  rpc: mocks.rpc,
  auth: { admin: { createUser: mocks.createUser, deleteUser: mocks.deleteUser } },
  from: (table: string) => table === "admin_audit_log"
    ? { insert: mocks.insert }
    : { upsert: mocks.upsert },
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.gate.mockResolvedValue({ ok: true, ctx: { userId: "administrator-id", service } });
  mocks.rpc.mockResolvedValue({ data: true, error: null });
  mocks.findUser.mockResolvedValue(null);
  mocks.createUser.mockResolvedValue({ data: { user: { id: "test-teacher-id" } }, error: null });
  mocks.deleteUser.mockResolvedValue({ error: null });
  mocks.upsert.mockResolvedValue({ error: null });
  mocks.insert.mockResolvedValue({ error: null });
});
describe("administrator beta test accounts", () => {
  it("requires administrator authorization before any account operation", async () => {
    mocks.gate.mockResolvedValue({ ok: false, error: "Admin access required." });
    expect((await createTeacherBetaTestAccount(input)).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.createUser).not.toHaveBeenCalled();
  });
  it("rejects invalid input and weak passwords before provisioning", async () => {
    for (const value of [null, {}, { ...input, email: "invalid" }, { ...input, password: "short" }, { ...input, fullName: 123 }]) {
      expect((await createTeacherBetaTestAccount(value as never)).ok).toBe(false);
    }
    expect(mocks.createUser).not.toHaveBeenCalled();
  });
  it("requires the beta restrictions migration", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "missing" } });
    expect((await createTeacherBetaTestAccount(input)).ok).toBe(false);
    expect(mocks.createUser).not.toHaveBeenCalled();
  });
  it("creates a ready Light beta login without returning or auditing the password", async () => {
    const result = await createTeacherBetaTestAccount(input);
    expect(result).toEqual({ ok: true, userId: "test-teacher-id", email: "test@example.test" });
    expect(mocks.createUser).toHaveBeenCalledWith(expect.objectContaining({
      email: "test@example.test",
      password: input.password,
      email_confirm: true,
      app_metadata: expect.objectContaining({
        teacher_tier: "light",
        teacher_experience: "beta",
        teacher_beta_test_account: true,
      }),
    }));
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
      actor_user_id: "administrator-id", target_id: "test-teacher-id",
      action: "teacher_beta_test_account_created",
    }));
    expect(JSON.stringify(result)).not.toContain(input.password);
    expect(JSON.stringify(mocks.insert.mock.calls)).not.toContain(input.password);
  });
  it("does not claim creation when an existing email is rejected", async () => {
    mocks.findUser.mockResolvedValue({ id: "existing-user" });
    expect((await createTeacherBetaTestAccount(input)).ok).toBe(false);
    expect(mocks.createUser).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("reports an audit failure separately from successful account creation", async () => {
    mocks.insert.mockResolvedValue({ error: { message: "offline" } });
    expect(await createTeacherBetaTestAccount(input)).toMatchObject({ ok: true, auditWarning: expect.any(String) });
  });
});
