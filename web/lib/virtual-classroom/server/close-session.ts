import "server-only";

import { clearDailyRoomOnSessionEnd } from "@/lib/daily/session-room";
import type { VirtualClassroomSessionRecord } from "@/lib/virtual-classroom/domain";
import {
  endVirtualClassroomSession,
  listWhiteboardRoomsForClassSession,
} from "@/lib/virtual-classroom/server/session";
import { endClassroomRuntimeSnapshot } from "@/lib/virtual-classroom/server/runtime-snapshot";
import { classroomRealtimeLifecycleAuthorityPilotEnabled } from "@/lib/classroom-realtime/shadow-mode";
import { classroomSessionUsesNativeRealtime } from "@/lib/virtual-classroom/native-provider";

/** End durable room state and Daily; retain cleanup for unmigrated learning tools. */
export async function finalizeVirtualClassroomSessionClose(
  session: Pick<
    VirtualClassroomSessionRecord,
    "id" | "status" | "liveblocksRoomId" | "classId" | "standaloneNativeRealtime" | "classLinkedNativeRealtime"
  >,
  actorUserId: string,
): Promise<void> {
  if (session.status === "ended") return;

  // A persistent native room must still be terminable if rollout flags change.
  const native = classroomSessionUsesNativeRealtime(session);
  const lifecycleAuthority = native || (Boolean(session.classId) && classroomRealtimeLifecycleAuthorityPilotEnabled());
  if (lifecycleAuthority) {
    const endedSnapshot = await endClassroomRuntimeSnapshot({
      sessionId: session.id,
      actorUserId,
    }).catch(() => null);
    if (!endedSnapshot) {
      throw new Error("Could not persist the classroom's final realtime state.");
    }
    if (!native) {
      const legacy = await import("./liveblocks-session");
      await legacy.markVcSessionEndedInStorage(session.liveblocksRoomId);
    }
  } else {
    const legacy = await import("./liveblocks-session");
    await legacy.markVcSessionEndedInStorage(session.liveblocksRoomId);
    await endClassroomRuntimeSnapshot({
      sessionId: session.id,
      actorUserId,
    }).catch(() => null);
  }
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

  if (!native) {
    const legacy = await import("./liveblocks-session");
    const whiteboardRooms = await listWhiteboardRoomsForClassSession(session.id);
    await legacy.deleteLiveblocksRooms([session.liveblocksRoomId, ...whiteboardRooms]);
  } else {
    // Previously opened learning tools may still own legacy child rooms. Their
    // optional cleanup must not prevent the native class or Daily call ending.
    try {
      const rooms = await listWhiteboardRoomsForClassSession(session.id);
      if (rooms.length) {
        const legacy = await import("./liveblocks-session");
        await legacy.deleteLiveblocksRooms(rooms);
      }
    } catch { console.warn("[classroom] Legacy learning-tool cleanup needs retry."); }
  }
}
