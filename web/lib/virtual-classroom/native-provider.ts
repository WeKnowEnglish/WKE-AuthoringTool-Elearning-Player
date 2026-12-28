import type { VirtualClassroomSessionRecord } from "./domain";

/** Select only the transport persisted when the room was created. */
export function classroomSessionUsesNativeRealtime(session: Pick<VirtualClassroomSessionRecord,
  "classId" | "standaloneNativeRealtime" | "classLinkedNativeRealtime"
>): boolean {
  return session.classId ? session.classLinkedNativeRealtime === true : session.standaloneNativeRealtime === true;
}
