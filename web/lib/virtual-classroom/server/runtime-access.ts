import "server-only";
import { getAppRole } from "@/lib/auth/roles";
import { hasNativeStandaloneMember } from "@/lib/virtual-classroom/server/standalone-membership";
import { createClient } from "@/lib/supabase/server";
import { requireWhiteboardStudent } from "@/lib/whiteboard/product/access";
import { requireVirtualClassroomSessionHost } from "@/lib/virtual-classroom/server/access";

import type { VirtualClassroomSessionRecord } from "@/lib/virtual-classroom/domain";
import {
  decodeVcMemberToken,
  vcHostMatchesJoinCode,
} from "@/lib/virtual-classroom/session-cookie";

export type VirtualClassroomRuntimeReader = {
  role: "host" | "member";
  userId: string | null;
  displayName: string | null;
  trialGeneration?: number;
};

/**
 * Validates the session-scoped cookies already used for the Liveblocks room.
 * This deliberately does not accept a supplied role or user id from a browser.
 */
export function resolveVirtualClassroomRuntimeReader(input: {
  session: Pick<VirtualClassroomSessionRecord, "id" | "joinCode" | "liveblocksRoomId">;
  hostCookie: string | null | undefined;
  memberCookie: string | null | undefined;
}): VirtualClassroomRuntimeReader | null {
  const member = decodeVcMemberToken(input.memberCookie);
  if (
    member &&
    member.sessionId === input.session.id &&
    member.joinCode === input.session.joinCode &&
    member.roomId === input.session.liveblocksRoomId
  ) {
    return {
      role: member.role,
      userId: member.userId,
      displayName: member.displayName,
    };
  }

  if (vcHostMatchesJoinCode(input.hostCookie, input.session.joinCode)) {
    return { role: "host", userId: null, displayName: null };
  }

  return null;
}

/** Native standalone rooms recover from Auth and the durable seat, not a cookie.
 * Errors from the membership store remain retryable for the explicit restore route.
 */
export async function authorizeNativeStandaloneMember(session: VirtualClassroomSessionRecord) {
  if (!session.standaloneNativeRealtime || session.classId || session.status !== "active" || session.endedAt) return null;
  const auth = await createClient();
  const { data: { user }, error } = await auth.auth.getUser();
  if (error || !user || !getAppRole(user) || user.id === session.createdBy) return null;
  if (!(await hasNativeStandaloneMember(session.id, user.id))) return null;
  return { role: "member" as const, userId: user.id,
    displayName: (user.user_metadata?.display_name as string | undefined)?.trim() || "Student" };
}

/** Recheck current account/ownership/enrollment before minting access or reading state. */
export async function authorizeVirtualClassroomRuntimeReader(input: {
  session: VirtualClassroomSessionRecord;
  hostCookie: string | null | undefined;
  memberCookie: string | null | undefined;
  /** Only the session metadata endpoint may report that a signed-in member’s classroom ended. */
  allowEndedMetadata?: boolean;
}): Promise<VirtualClassroomRuntimeReader | null> {
  if (input.session.trialNative) {
    const { authorizeTrial } = await import("@/lib/trial-classroom/server");
    const access = await authorizeTrial(input.session.id, input.allowEndedMetadata);
    if (!access || (!input.allowEndedMetadata && access.role === "member" && access.trial.state !== "live")) return null;
    return { role: access.role, userId: access.userId, displayName: access.displayName, trialGeneration: access.trial.generation };
  }
  if (!input.allowEndedMetadata && !input.session.standaloneNativeRealtime && !input.session.classLinkedNativeRealtime) return null;
  if (!input.allowEndedMetadata && (input.session.status !== "active" || input.session.endedAt)) return null;
  if (input.session.standaloneNativeRealtime) {
    try {
      // Native providers always use the current account, even if a stale cookie
      // belongs to another account. A current owner alone has host authority.
      try {
        const teacher = await requireVirtualClassroomSessionHost(input.session);
        return { role: "host", userId: teacher.userId, displayName: teacher.displayName };
      } catch {
        return await authorizeNativeStandaloneMember(input.session);
      }
    } catch { return null; }
  }
  const reader = resolveVirtualClassroomRuntimeReader(input);
  if (!reader) return null;
  try {
    if (reader.role === "host") {
      const teacher = await requireVirtualClassroomSessionHost(input.session);
      if (reader.userId && reader.userId !== teacher.userId) return null;
      return { role: "host", userId: teacher.userId, displayName: teacher.displayName };
    }
    if (input.session.classId) {
      if (input.session.classLinkedNativeRealtime && !input.allowEndedMetadata &&
          input.session.classPhase !== "waiting" && input.session.classPhase !== "live") return null;
      const student = await requireWhiteboardStudent(input.session.classId);
      if (student.userId !== reader.userId) return null;
      return { role: "member", userId: student.userId, displayName: student.displayName };
    }
    const auth = await createClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user || !getAppRole(user) || user.id !== reader.userId) return null;
    return { role: "member", userId: user.id,
      displayName: (user.user_metadata?.display_name as string | undefined)?.trim() ||
        reader.displayName || "Student" };
  } catch {
    return null;
  }
}
