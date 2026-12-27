import "server-only";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";

async function membershipRpc(name: string, args: Record<string, string>): Promise<boolean> {
  const supabase = createServiceRoleSupabase();
  if (!supabase) throw new Error("Standalone classroom membership is unavailable.");
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error("Standalone classroom membership is unavailable.");
  return data === true;
}

/** Server routes must verify the current account and exact invite before calling. */
export function admitNativeStandaloneMember(sessionId: string, joinCode: string, userId: string) {
  return membershipRpc("admit_standalone_classroom_member", {
    p_session_id: sessionId, p_join_code: joinCode.toUpperCase(), p_user_id: userId,
  });
}

/** Check on every protected route. A previously signed cookie is not enough. */
export function hasNativeStandaloneMember(sessionId: string, userId: string) {
  return membershipRpc("has_standalone_classroom_member", {
    p_session_id: sessionId, p_user_id: userId,
  });
}

/** Caller must verify the current teacher owns this session. */
export function revokeNativeStandaloneMember(sessionId: string, hostId: string, userId: string) {
  return membershipRpc("revoke_standalone_classroom_member", {
    p_session_id: sessionId, p_host_id: hostId, p_user_id: userId,
  });
}
