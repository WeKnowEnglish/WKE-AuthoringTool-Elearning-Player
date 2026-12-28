import { beforeEach, describe, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({ user: vi.fn(), service: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: fake.user } }) }));
vi.mock("@/lib/supabase/service-role-client", () => ({ createServiceRoleSupabase: fake.service }));
import { requireAdminContext } from "@/lib/admin/admin-context";

describe("admin lead access uses the verified existing role gate", () => {
  beforeEach(() => { vi.clearAllMocks(); fake.service.mockReturnValue({ service: true }); });
  for (const user of [
    null,
    { id: "student", email: "student@example.test", app_metadata: { role: "student", admin: true } },
    { id: "teacher", email: "teacher@example.test", app_metadata: { role: "teacher", teacher_access_status: "approved" } },
    { id: "parent", email: "parent@example.test", app_metadata: { role: "parent" } },
  ]) {
    it(`denies ${user?.id ?? "anonymous"} before creating a service role client`, async () => {
      fake.user.mockResolvedValue({ data: { user } });
      expect(await requireAdminContext()).toEqual({ ok: false, error: "Admin access required." });
      expect(fake.service).not.toHaveBeenCalled();
    });
  }
  it("permits the authenticated, approved admin", async () => {
    fake.user.mockResolvedValue({ data: { user: { id: "admin", email: "owner@example.test", app_metadata: { role: "teacher", teacher_access_status: "approved", admin: true } } } });
    expect((await requireAdminContext()).ok).toBe(true);
    expect(fake.service).toHaveBeenCalledOnce();
  });
});
