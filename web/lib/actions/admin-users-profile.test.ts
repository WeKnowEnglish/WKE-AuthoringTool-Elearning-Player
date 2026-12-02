import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ gate: vi.fn(), getUser: vi.fn(), updateUser: vi.fn(), audit: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/admin/admin-context", () => ({ requireAdminContext: mocks.gate, findAuthUserByEmail: vi.fn(), listAuthUsersPaginated: vi.fn() }));
vi.mock("@/lib/admin/audit-log", () => ({ recordAdminAuditEvent: mocks.audit }));
import { setTeacherAccessProfile } from "./admin-users";
const service = { auth: { admin: { getUserById: mocks.getUser, updateUserById: mocks.updateUser } } };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.gate.mockResolvedValue({ ok: true, ctx: { userId: "administrator", service } });
  mocks.getUser.mockResolvedValue({ data: { user: { id: "teacher", email: "teacher@example.test", app_metadata: {
    role: "teacher", teacher_tier: "plus", teacher_experience: "beta", teacher_access_status: "suspended", must_change_password: false, admin: false,
  } } }, error: null });
  mocks.updateUser.mockResolvedValue({ error: null });
});
describe("administrator teacher access profiles", () => {
  it("requires an administrator before reading or updating accounts", async () => {
    mocks.gate.mockResolvedValue({ ok: false, error: "Admin access required." });
    expect((await setTeacherAccessProfile({ userId: "teacher", accessProfile: "beta" })).ok).toBe(false);
    expect(mocks.getUser).not.toHaveBeenCalled(); expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it("rejects unknown profiles and non-teacher accounts", async () => {
    expect((await setTeacherAccessProfile({ userId: "teacher", accessProfile: "owner" as never })).ok).toBe(false);
    mocks.getUser.mockResolvedValue({ data: { user: { app_metadata: { role: "student" } } }, error: null });
    expect((await setTeacherAccessProfile({ userId: "student", accessProfile: "beta" })).ok).toBe(false);
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });
  it.each(["beta", "light", "plus"] as const)("changes to %s while preserving suspension, passwords, and other metadata", async (profile) => {
    expect(await setTeacherAccessProfile({ userId: "teacher", accessProfile: profile })).toEqual({ ok: true });
    const patch = mocks.updateUser.mock.calls[0][1];
    expect(patch).not.toHaveProperty("password");
    expect(patch.app_metadata).toMatchObject({ role: "teacher", teacher_tier: profile === "plus" ? "plus" : "light", teacher_access_status: "suspended", must_change_password: false, admin: false });
    if (profile === "beta") expect(patch.app_metadata.teacher_experience).toBe("beta");
    else expect(patch.app_metadata).not.toHaveProperty("teacher_experience");
    expect(mocks.audit).toHaveBeenCalledWith(service, expect.objectContaining({ targetId: "teacher", action: "teacher.access_profile_changed" }));
  });
  it("reports persistence failures without claiming an access change", async () => {
    mocks.updateUser.mockResolvedValue({ error: { message: "Account update failed" } });
    expect((await setTeacherAccessProfile({ userId: "teacher", accessProfile: "beta" })).ok).toBe(false);
    expect(mocks.audit).not.toHaveBeenCalled();
  });
});
