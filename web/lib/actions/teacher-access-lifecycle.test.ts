import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ gate: vi.fn(), rpc: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/admin/admin-context", () => ({ requireAdminContext: mocks.gate }));
import { setTeacherAccessStatus } from "./teacher-access-lifecycle";
const teacherId = "11111111-1111-4111-8111-111111111111";
const actorId = "22222222-2222-4222-8222-222222222222";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.gate.mockResolvedValue({ ok: true, ctx: { userId: actorId, service: { rpc: mocks.rpc } } });
  mocks.rpc.mockResolvedValue({ error: null });
});
describe("administrator teacher suspension", () => {
  it("rejects callers without admin authorization before any service operation", async () => {
    mocks.gate.mockResolvedValue({ ok: false, error: "Admin access required." });
    expect((await setTeacherAccessStatus({ userId: teacherId, status: "suspended" })).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects self suspension and malformed input", async () => {
    for (const input of [
      { userId: actorId, status: "suspended" },
      { userId: "bad-id", status: "approved" },
      { userId: teacherId, status: "other" },
    ]) expect((await setTeacherAccessStatus(input as never)).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it.each(["approved", "suspended"] as const)("uses the atomic audited operation for %s", async (status) => {
    expect(await setTeacherAccessStatus({ userId: teacherId, status })).toEqual({ ok: true });
    expect(mocks.rpc).toHaveBeenCalledWith("set_teacher_account_access", {
      p_actor_id: actorId, p_teacher_id: teacherId, p_status: status,
    });
  });
  it("reports failed persistence without claiming success", async () => {
    mocks.rpc.mockResolvedValue({ error: { message: "Database unavailable" } });
    expect(await setTeacherAccessStatus({ userId: teacherId, status: "suspended" })).toMatchObject({ ok: false });
  });
});
