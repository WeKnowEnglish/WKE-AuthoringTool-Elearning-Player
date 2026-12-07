import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ user: vi.fn(), previous: vi.fn(), insert: vi.fn(), rpc: vi.fn(), service: vi.fn(), support: vi.fn(), users: vi.fn(), allow: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({
  auth: { getUser: mocks.user }, rpc: mocks.rpc,
  from: () => ({
    select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: mocks.previous }) }) }),
    insert: mocks.insert,
  }),
}) }));
vi.mock("@/lib/supabase/service-role-client", () => ({ createServiceRoleSupabase: mocks.service }));
vi.mock("@/lib/admin/admin-context", () => ({ listAuthUsersPaginated: mocks.users }));
vi.mock("@/lib/rate-limit/memory", () => ({ rateLimitAllow: mocks.allow }));
import { submitTeacherBetaFeedback } from "./teacher-beta-feedback";
const input = { requestId: "11111111-1111-4111-8111-111111111111", category: "problem" as const, message: "The quiz preview stopped after the first question.", contextPath: "/teacher/beta/feedback" };
const body = `Teacher beta feedback · problem\nPage: ${input.contextPath}\n\n${input.message}`;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.user.mockResolvedValue({ data: { user: { id: "teacher-id", app_metadata: { role: "teacher" } } } });
  mocks.previous.mockResolvedValue({ data: null, error: null });
  mocks.allow.mockReturnValue(true);
  mocks.users.mockResolvedValue([{ id: "support-id", app_metadata: { role: "teacher", admin: true } }]);
  mocks.service.mockReturnValue({ from: () => ({ select: () => ({ in: () => ({ eq: () => ({ order: () => ({ limit: () => ({ maybeSingle: mocks.support }) }) }) }) }) }) });
  mocks.support.mockResolvedValue({ data: { user_id: "support-id" }, error: null });
  mocks.rpc.mockResolvedValue({ data: "conversation-id", error: null });
  mocks.insert.mockResolvedValue({ error: null });
});
describe("teacher beta feedback delivery", () => {
  it("saves feedback as a teacher-owned message in an administrator conversation", async () => {
    expect(await submitTeacherBetaFeedback(input)).toEqual({ ok: true, reference: input.requestId, conversationId: "conversation-id" });
    expect(mocks.rpc).toHaveBeenCalledWith("get_or_create_teacher_direct_conversation", { p_other_user_id: "support-id" });
    expect(mocks.insert).toHaveBeenCalledWith({ id: input.requestId, sender_id: "teacher-id", conversation_id: "conversation-id", body });
  });
  it("does not send or report receipt for unauthenticated users", async () => {
    mocks.user.mockResolvedValue({ data: { user: null } });
    expect((await submitTeacherBetaFeedback(input)).ok).toBe(false);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("returns an existing receipt after an ambiguous network response without sending twice", async () => {
    mocks.previous.mockResolvedValue({ data: { id: input.requestId, conversation_id: "saved-conversation", body }, error: null });
    expect(await submitTeacherBetaFeedback(input)).toMatchObject({ ok: true, conversationId: "saved-conversation" });
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("does not reuse a reference for different feedback", async () => {
    mocks.previous.mockResolvedValue({ data: { id: input.requestId, conversation_id: "saved-conversation", body: "different feedback" }, error: null });
    expect((await submitTeacherBetaFeedback(input)).ok).toBe(false);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("does not claim receipt when support is missing or persistence fails", async () => {
    mocks.users.mockResolvedValueOnce([]);
    expect((await submitTeacherBetaFeedback(input)).ok).toBe(false);
    mocks.insert.mockResolvedValue({ error: { message: "offline" } });
    expect((await submitTeacherBetaFeedback(input)).ok).toBe(false);
  });
  it("rejects invalid payloads and rate limits new feedback", async () => {
    expect((await submitTeacherBetaFeedback({ ...input, contextPath: "https://external.test" })).ok).toBe(false);
    mocks.allow.mockReturnValue(false);
    expect((await submitTeacherBetaFeedback(input)).ok).toBe(false);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
