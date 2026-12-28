import "server-only";

import { clearDailyRoomOnSessionEnd } from "@/lib/daily/session-room";
import type { VirtualClassroomSessionRecord } from "@/lib/virtual-classroom/domain";
import {
  endVirtualClassroomSession,
} from "@/lib/virtual-classroom/server/session";
import { endClassroomRuntimeSnapshot } from "@/lib/virtual-classroom/server/runtime-snapshot";
import { classroomSessionUsesNativeRealtime } from "@/lib/virtual-classroom/native-provider";

/** End native durable state and Daily only. Historical rooms are never mutated. */
export async function finalizeVirtualClassroomSessionClose(
  session: Pick<
    VirtualClassroomSessionRecord,
    "id" | "status" | "liveblocksRoomId" | "classId" | "standaloneNativeRealtime" | "classLinkedNativeRealtime"
  >,
  actorUserId: string,
): Promise<void> {
  if (session.status === "ended") return;

  if (!classroomSessionUsesNativeRealtime(session)) throw new Error("Historical classroom records are read-only.");
  const endedSnapshot = await endClassroomRuntimeSnapshot({sessionId:session.id,actorUserId}).catch(()=>null);
  if (!endedSnapshot) throw new Error("Could not persist the classroom final realtime state.");
  const ended = await endVirtualClassroomSession(session.id);
  if (!ended) {
    throw new Error(
      "Could not persist session end (is SUPABASE_SERVICE_ROLE_KEY configured?).",
    );
  }
  try {
    await clearDailyRoomOnSessionEnd(session.id);
  } catch {
    // Non-fatal once DB row is ended.
  }

}
