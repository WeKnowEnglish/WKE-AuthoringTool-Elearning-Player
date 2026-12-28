import "server-only";

import { randomBytes } from "node:crypto";
import { generateJoinCode } from "@/lib/classroom-tools/join-code";
import { classLinkedNativeCreationEnabled, standaloneNativeCreationEnabled } from "./class-linked-pilot";
import { requireClassroomCookieSecret } from "@/lib/virtual-classroom/session-cookie";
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
  classLinkedNativeRealtime?: boolean;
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
  if (!(input.classId ? classLinkedNativeCreationEnabled(input.classId) : standaloneNativeCreationEnabled(input.teacher.userId))) throw new Error("Native live classroom is not enabled for this account/class in this environment yet.");
  requireClassroomCookieSecret();
  const standaloneNativeRealtime = !input.classId;
  const classLinkedNativeRealtime = !!input.classId;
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
    ...(classLinkedNativeRealtime ? { classLinkedNativeRealtime: true } : {}),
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
  if (!runtimeSeed.ok) {
    await updateVirtualClassroomSessionPhase(sessionId, "ended").catch(() => null);
    throw new Error("Classroom recovery state is unavailable. Please retry.");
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
    classLinkedNativeRealtime,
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
