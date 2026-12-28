import type { VirtualClassroomSessionRecord } from "./domain";
import { classroomSessionUsesNativeRealtime } from "./native-provider";

/** Historical child tools are permanently read-only in this runtime. */
export function legacyLiveToolsDisabled(): boolean {
  return true;
}

/** A native full classroom never mounts or mutates a legacy live child room. */
export function legacyChildIsReadOnly(session: Pick<VirtualClassroomSessionRecord,
  "classId" | "standaloneNativeRealtime" | "classLinkedNativeRealtime"
>): boolean {
  return legacyLiveToolsDisabled() || classroomSessionUsesNativeRealtime(session);
}

export const LEGACY_LIVE_ACTIVITY_MESSAGE = "This older live activity is read-only. Use the classroom shared document or whiteboard, or choose an Activity Builder vocabulary activity.";
