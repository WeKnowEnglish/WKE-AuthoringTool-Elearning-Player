import "server-only";
import { LiveObject, toPlainLson, type PlainLsonObject } from "@liveblocks/client";
import { Liveblocks } from "@liveblocks/node";
import { assertLiveblocksSecret } from "@/lib/env/liveblocks-server";
import { createVirtualClassroomInitialStorage } from "@/lib/virtual-classroom/liveblocks/initial-storage";
import { ensureVcMember } from "./liveblocks-session";
export function assertLegacyClassroomConfigured() { assertLiveblocksSecret(); }
export type EnsureHostRoomInput = {
  sessionId: string;
  joinCode: string;
  roomId: string;
  classId: string | null;
  title: string;
  teacher: { userId: string; displayName: string };
};

/**
 * Idempotently provision or repair the collaboration room behind a persisted
 * classroom session. A teacher reopening a valid session can therefore recover
 * from a partial first launch instead of being stranded on "room not found."
 */
export async function ensureVirtualClassroomHostRoom(
  input: EnsureHostRoomInput,
): Promise<void> {
  const secret = assertLiveblocksSecret();
  const liveblocks = new Liveblocks({ secret });
  await liveblocks.getOrCreateRoom(input.roomId, { defaultAccesses: [] });

  const initial = createVirtualClassroomInitialStorage({
    sessionId: input.sessionId,
    joinCode: input.joinCode,
    classId: input.classId ?? "",
    hostUserId: input.teacher.userId,
    title: input.title,
  });
  const root = new LiveObject(initial);
  const plain = toPlainLson(root) as PlainLsonObject;
  try {
    await liveblocks.initializeStorageDocument(input.roomId, plain);
  } catch {
    // Expected when an already-initialized room is being reopened.
  }

  await ensureVcMember({
    roomId: input.roomId,
    userId: input.teacher.userId,
    displayName: input.teacher.displayName,
    role: "host",
  });
}
