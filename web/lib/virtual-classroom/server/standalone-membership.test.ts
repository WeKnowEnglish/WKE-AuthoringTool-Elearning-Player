import { beforeEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ client: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/supabase/service-role-client", () => ({ createServiceRoleSupabase: mock.client }));
import { admitNativeStandaloneMember, hasNativeStandaloneMember, revokeNativeStandaloneMember } from "./standalone-membership";

beforeEach(() => {
  vi.resetAllMocks();
  mock.client.mockReturnValue({ rpc: mock.rpc });
  mock.rpc.mockResolvedValue({ data: true, error: null });
});
it("sends exact session, normalized invite and verified account to service-only admission", async () => {
  expect(await admitNativeStandaloneMember("vcs_ABC123","abc123","user")).toBe(true);
  expect(mock.rpc).toHaveBeenCalledWith("admit_standalone_classroom_member",{
    p_session_id:"vcs_ABC123", p_join_code:"ABC123", p_user_id:"user"
  });
});
it("checks and revokes only the identified session and user", async () => {
  await hasNativeStandaloneMember("vcs_ABC123","user");
  expect(mock.rpc).toHaveBeenCalledWith("has_standalone_classroom_member",{p_session_id:"vcs_ABC123",p_user_id:"user"});
  await revokeNativeStandaloneMember("vcs_ABC123","teacher","user");
  expect(mock.rpc).toHaveBeenCalledWith("revoke_standalone_classroom_member",{p_session_id:"vcs_ABC123",p_host_id:"teacher",p_user_id:"user"});
});
it("does not mistake a missing, false or non-boolean response for admission", async () => {
  for (const data of [null,false,"true",1]) {
    mock.rpc.mockResolvedValue({data,error:null});
    expect(await hasNativeStandaloneMember("vcs_ABC123","user")).toBe(false);
  }
});
it("fails closed when the schema or service is inaccessible", async () => {
  mock.rpc.mockResolvedValue({data:null,error:{message:"private DB details"}});
  await expect(hasNativeStandaloneMember("vcs_ABC123","user")).rejects.toThrow("Standalone classroom membership is unavailable");
  mock.client.mockReturnValue(null);
  await expect(admitNativeStandaloneMember("vcs_ABC123","ABC123","user")).rejects.toThrow("Standalone classroom membership is unavailable");
});
