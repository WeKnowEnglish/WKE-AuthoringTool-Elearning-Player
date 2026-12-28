import "server-only";

import { cookies } from "next/headers";
import { evaluateSessionJoinability } from "@/lib/daily/join-window";
import { resolveDailyScheduleBind } from "@/lib/daily/schedule-bind";
import type { VirtualClassroomSessionWithDaily } from "@/lib/daily/session-room";
import type { DailyCallRole } from "@/lib/daily/types";
import {
  VC_HOST_COOKIE,
  VC_MEMBER_COOKIE,
} from "@/lib/virtual-classroom/session-cookie";
import { classroomSessionUsesNativeRealtime } from "@/lib/virtual-classroom/native-provider";
import { authorizeVirtualClassroomRuntimeReader } from "@/lib/virtual-classroom/server/runtime-access";

export type DailyTokenAuthSuccess = {
  ok: true;
  userId: string;
  displayName: string;
  role: DailyCallRole;
};

export type DailyTokenAuthFailure = {
  ok: false;
  status: number;
  code: string;
  message: string;
};

export type DailyTokenAuthResult = DailyTokenAuthSuccess | DailyTokenAuthFailure;

type IdentityResult = DailyTokenAuthSuccess | DailyTokenAuthFailure;

/**
 * Session membership → Daily identity.
 * Teacher/owner requires a valid **signed** host cookie (never trust member.role).
 */
export async function resolveDailyIdentity(
  session: VirtualClassroomSessionWithDaily,
): Promise<IdentityResult> {
  const cookieStore = await cookies();
  if (classroomSessionUsesNativeRealtime(session)) {
    const reader = await authorizeVirtualClassroomRuntimeReader({ session,
      hostCookie: cookieStore.get(VC_HOST_COOKIE)?.value,
      memberCookie: cookieStore.get(VC_MEMBER_COOKIE)?.value });
    if (!reader?.userId) return { ok: false, status: 403, code: "not_authorized", message: "Join this classroom with your signed-in account first." };
    return { ok: true, userId: reader.userId, displayName: reader.displayName || "Participant",
      role: reader.role === "host" ? "teacher" : "student" };
  }
  return { ok: false, status: 403, code: "not_authorized", message: "This historical classroom is retired. Join a new classroom." };
}

export type DailyAuthorizeOptions = {
  /** Skip schedule early-join (room metadata probe). */
  ignoreEarlyJoin?: boolean;
  /** Skip room expiry (provisional leave while still connected). */
  ignoreRoomExpiry?: boolean;
  /** Skip schedule bind lookup + join window entirely (identity only). */
  identityOnly?: boolean;
};

/**
 * Authorize a Daily participant. Default: full token join gate.
 */
export async function authorizeDailyMeetingToken(
  session: VirtualClassroomSessionWithDaily,
  options: DailyAuthorizeOptions = {},
): Promise<DailyTokenAuthResult> {
  const identity = await resolveDailyIdentity(session);
  if (!identity.ok) return identity;

  if (options.identityOnly) {
    return identity;
  }

  const bind = await resolveDailyScheduleBind({
    classId: session.classId,
    createdAt: session.createdAt,
  });

  const joinability = evaluateSessionJoinability({
    status: session.status,
    endedAt: session.endedAt,
    roomExpiresAt: session.dailyRoomExpiresAt,
    scheduledStartsAt: bind?.live.startsAt ?? null,
    role: identity.role,
    ignoreEarlyJoin: options.ignoreEarlyJoin,
    ignoreRoomExpiry: options.ignoreRoomExpiry,
  });

  if (!joinability.ok) {
    return {
      ok: false,
      status: 403,
      code: joinability.code,
      message: joinability.message,
    };
  }

  return identity;
}
