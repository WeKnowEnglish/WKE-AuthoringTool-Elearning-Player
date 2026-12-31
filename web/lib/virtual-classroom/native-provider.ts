import type { VirtualClassroomSessionRecord } from "./domain";

/** Select only the transport persisted when the room was created. */
export function classroomSessionUsesNativeRealtime(session: Pick<VirtualClassroomSessionRecord,
  "trialNative" | "classId" | "standaloneNativeRealtime" | "classLinkedNativeRealtime"
>): boolean {
  if (session.trialNative) return true;
  return session.classId ? session.classLinkedNativeRealtime === true : session.standaloneNativeRealtime === true;
}
