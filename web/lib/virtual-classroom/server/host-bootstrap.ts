import "server-only";

import { randomBytes } from "node:crypto";
import { generateJoinCode } from "@/lib/board-game/liveblocks/join-code";
import {
  classroomRealtimeNativeShellAuthorityReady,
  classroomRealtimeNativeShellPilotEnabled,
} from "@/lib/classroom-realtime/shadow-mode";
import {
  classSessionIdFromJoinCode,
  toVirtualClassroomRoomId,
} from "@/lib/virtual-classroom/room-id";
import {
  encodeVcMemberToken,
  formatVcHostCookie,
} from "@/lib/virtual-classroom/session-cookie";
import {
  createInitialClassroomRuntimeSnapshot,
  seedClassroomRuntimeSnapshot,
} from "@/lib/virtual-classroom/server/runtime-snapshot";
import {
  createVirtualClassroomSession,
  updateVirtualClassroomSessionPhase,
} from "@/lib/virtual-classroom/server/session";

export type HostVirtualClassroomResult = {
  sessionId: string;
  joinCode: string;
  roomId: string;
  classId: string | null;
  standaloneNativeRealtime?: boolean;
  classLessonId: string | null;
  title: string;
  userId: string;
  displayName: string;
  role: "host";
  hostCookie: string;
  memberToken: string;
  /** Present when Daily is enabled and room attach succeeded. */
  dailyRoomUrl: string | null;
};

/** Compatibility adapter, loaded only for an explicitly legacy session. */
export async function ensureVirtualClassroomHostRoom(input: import("./legacy-host-room").EnsureHostRoomInput): Promise<void> {
  const legacy = await import("./legacy-host-room");
  await legacy.ensureVirtualClassroomHostRoom(input);
}

/** Shared bootstrap for class-linked and one-off Virtual Classroom hosts. */
export async function bootstrapVirtualClassroomHost(input: {
  teacher: { userId: string; displayName: string };
  classId: string | null;
  standaloneNativeRealtime?: boolean;
  classLessonId?: string | null;
  title?: string;
  meetingSlotId?: string | null;
  occurrenceStartsAt?: string | null;
  occurrenceEndsAt?: string | null;
  sessionKind?: "scheduled" | "extra";
  classPhase?: "prep" | "waiting" | "live" | "ended";
  /** When true, do not end other active sessions for the class (reuse path handles that). */
  skipEndOthers?: boolean;
}): Promise<HostVirtualClassroomResult> {
  const standaloneNativeRealtime = !input.classId && input.standaloneNativeRealtime === true &&
    process.env.CLASSROOM_REALTIME_STANDALONE_NATIVE_PILOT === "true";
  const authorityReady = classroomRealtimeNativeShellPilotEnabled() &&
    classroomRealtimeNativeShellAuthorityReady();
  if (standaloneNativeRealtime && !authorityReady) {
    throw new Error("Native classroom recovery is unavailable. Please retry.");
  }
  const nativeSupabaseShellRequested =
    (Boolean(input.classId) || standaloneNativeRealtime) && authorityReady;
  if (!nativeSupabaseShellRequested) {
    const legacy = await import("./legacy-host-room");
    legacy.assertLegacyClassroomConfigured();
  }
  const joinCode = generateJoinCode();
  const sessionId = classSessionIdFromJoinCode(joinCode);
  const roomId = toVirtualClassroomRoomId(joinCode);
  const hostSecret = randomBytes(24).toString("hex");
  const title =
    input.title?.trim() ||
    (input.classId ? "Virtual Classroom" : "One-off Virtual Classroom");
  const classLessonId = input.classId ? (input.classLessonId ?? null) : null;
  const sessionKind =
    input.sessionKind ??
    (input.classId && input.meetingSlotId ? "scheduled" : "extra");
  const classPhase = input.classPhase ?? "live";

  await createVirtualClassroomSession({
    id: sessionId,
    classId: input.classId,
    ...(standaloneNativeRealtime ? { standaloneNativeRealtime: true } : {}),
    classLessonId,
    joinCode,
    liveblocksRoomId: roomId,
    title,
    createdBy: input.teacher.userId,
    meetingSlotId: input.meetingSlotId ?? null,
    occurrenceStartsAt: input.occurrenceStartsAt ?? null,
    occurrenceEndsAt: input.occurrenceEndsAt ?? null,
    sessionKind,
    classPhase,
  });

  // A native room requires durable state before entry. It must never silently
  // start another provider when persistence is unavailable.
  const runtimeSeed = await seedClassroomRuntimeSnapshot(
    createInitialClassroomRuntimeSnapshot({
      sessionId,
      actorUserId: input.teacher.userId,
    }),
  ).catch(async (error) => {
    await updateVirtualClassroomSessionPhase(sessionId, "ended").catch(() => null);
    throw error;
  });
  if (nativeSupabaseShellRequested && !runtimeSeed.ok) {
    await updateVirtualClassroomSessionPhase(sessionId, "ended").catch(() => null);
    throw new Error("Classroom recovery state is unavailable. Please retry.");
  }
  const nativeSupabaseShell = nativeSupabaseShellRequested;

  if (!nativeSupabaseShell) {
    try {
      await ensureVirtualClassroomHostRoom({
        sessionId,
        joinCode,
        roomId,
        classId: input.classId,
        title,
        teacher: input.teacher,
      });
    } catch (error) {
      // Do not leave an active database session pointing at an unusable room.
      await updateVirtualClassroomSessionPhase(sessionId, "ended").catch(() => null);
      throw error;
    }
  }

  // Daily room creation is intentionally deferred to the token request. It no
  // longer blocks navigation into the classroom, and the SDK loads in parallel.
  const dailyRoomUrl: string | null = null;

  const memberToken = encodeVcMemberToken({
    sessionId,
    joinCode,
    roomId,
    userId: input.teacher.userId,
    displayName: input.teacher.displayName,
    role: "host",
  });

  return {
    sessionId,
    joinCode,
    roomId,
    classId: input.classId,
    standaloneNativeRealtime,
    classLessonId,
    title,
    userId: input.teacher.userId,
    displayName: input.teacher.displayName,
    role: "host",
    hostCookie: formatVcHostCookie(joinCode, hostSecret),
    memberToken,
    dailyRoomUrl,
  };
}
