import type { VirtualClassroomSessionRecord } from "./domain";
import { classroomSessionUsesNativeRealtime } from "./native-provider";

/** Preview-wide opt-in. Only enable after all old child rounds are idle or saved. */
export function legacyLiveToolsDisabled(): boolean {
  return process.env.NEXT_PUBLIC_CLASSROOM_LEGACY_LIVE_TOOLS_DISABLED === "true";
}

/** A native full classroom never mounts or mutates a legacy live child room. */
export function legacyChildIsReadOnly(session: Pick<VirtualClassroomSessionRecord,
  "classId" | "standaloneNativeRealtime" | "classLinkedNativeRealtime"
>): boolean {
  return legacyLiveToolsDisabled() || classroomSessionUsesNativeRealtime(session);
}

export const LEGACY_LIVE_ACTIVITY_MESSAGE = "This older live activity is read-only. Use the classroom shared document or whiteboard, or choose an Activity Builder vocabulary activity.";
