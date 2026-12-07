import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  enabled: vi.fn(), service: vi.fn(), rpc: vi.fn(), from: vi.fn(),
  createUser: vi.fn(), deleteUser: vi.fn(), lookup: vi.fn(), insert: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "192.0.2.10" }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/service-role-client", () => ({ createServiceRoleSupabase: mocks.service }));
vi.mock("@/lib/auth/student-registration-policy", () => ({
  isStudentSelfRegistrationEnabled: mocks.enabled,
  STUDENT_SELF_REGISTRATION_DISABLED_MESSAGE: "Signup disabled",
}));
import { registerStudentAccount } from "./student-auth";

describe("student self registration", () => {
  const input = { username: "NewStudent", pin: "123456", learningBand: "a1" };
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.enabled.mockReturnValue(true);
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    mocks.lookup.mockResolvedValue({ data: null, error: null });
    mocks.insert.mockResolvedValue({ error: null });
    mocks.from.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle: mocks.lookup }) }), insert: mocks.insert });
    mocks.createUser.mockResolvedValue({ data: { user: { id: "new-student-id" } }, error: null });
    mocks.service.mockReturnValue({ rpc: mocks.rpc, from: mocks.from, auth: { admin: { createUser: mocks.createUser, deleteUser: mocks.deleteUser } } });
  });
  it("honors the signup switch before privileged access", async () => {
    mocks.enabled.mockReturnValue(false);
    expect((await registerStudentAccount(input)).ok).toBe(false);
    expect(mocks.service).not.toHaveBeenCalled();
  });
  it("requires six numbers for new accounts", async () => {
    expect(await registerStudentAccount({ ...input, pin: "1234" })).toEqual({ ok: false, error: "Choose a secret code with 6 numbers." });
    expect(mocks.service).not.toHaveBeenCalled();
  });
  it.each([{ data: false, error: null }, { data: null, error: { message: "offline" } }])("fails closed when quotas refuse or fail: %j", async (result) => {
    mocks.rpc.mockResolvedValue(result);
    expect((await registerStudentAccount(input)).ok).toBe(false);
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.createUser).not.toHaveBeenCalled();
  });
  it("creates a student with the selected learning band after shared quota approval", async () => {
    expect((await registerStudentAccount(input)).ok).toBe(true);
    expect(mocks.rpc).toHaveBeenCalledWith("consume_student_registration_limits", {
      p_client_key: expect.stringMatching(/^[0-9a-f]{24}$/), p_username_key: expect.stringMatching(/^[0-9a-f]{24}$/),
    });
    expect(mocks.rpc.mock.invocationCallOrder[0]).toBeLessThan(mocks.createUser.mock.invocationCallOrder[0]);
    expect(mocks.createUser).toHaveBeenCalledWith(expect.objectContaining({ app_metadata: { role: "student" }, user_metadata: expect.objectContaining({ learning_band: "a1" }) }));
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "new-student-id", learning_band: "a1" }));
  });
  it("removes only the newly created account if profile creation fails", async () => {
    mocks.insert.mockResolvedValue({ error: { message: "Profile failed" } });
    expect((await registerStudentAccount(input)).ok).toBe(false);
    expect(mocks.deleteUser).toHaveBeenCalledWith("new-student-id");
  });
});
