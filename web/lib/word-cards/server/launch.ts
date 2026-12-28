import "server-only";

import { setVcActiveActivity } from "@/lib/virtual-classroom/server/liveblocks-session";
import type { VirtualClassroomSessionRecord } from "@/lib/virtual-classroom/domain";
import type { WordCardsParticipationMode } from "@/lib/word-cards/domain";
import { ensureParticipantAndCard } from "@/lib/word-cards/server/commands";
import { getActiveWordCardRoundForSession } from "@/lib/word-cards/server/persistence";
import { legacyChildIsReadOnly, LEGACY_LIVE_ACTIVITY_MESSAGE } from "@/lib/virtual-classroom/legacy-live-tools";

export type LaunchWordCardsResult = {
  roundId: string;
  roomId: string;
  joinCode: string;
  vcSessionId: string;
  label: string;
  reused: boolean;
  participationMode: WordCardsParticipationMode;
  groupsAssigned: number;
};

export async function launchWordCardsRound(input: {
  session: VirtualClassroomSessionRecord;
  teacher: { userId: string; displayName: string };
  title?: string;
  instructions?: string;
  successCriteria?: string;
  wordList?: string | string[];
  participationMode?: WordCardsParticipationMode;
  timerMinutes?: number;
}): Promise<LaunchWordCardsResult> {
  if (input.session.status !== "active" || input.session.createdBy !== input.teacher.userId) {
    throw new Error("Current classroom host access is required.");
  }
  if (legacyChildIsReadOnly(input.session)) throw new Error(LEGACY_LIVE_ACTIVITY_MESSAGE);
  const fromDb = await getActiveWordCardRoundForSession(input.session.id);
  if (fromDb) {
    if (fromDb.createdBy !== input.teacher.userId) throw new Error("This activity belongs to another teacher.");
    await ensureParticipantAndCard({
      roomId: fromDb.liveblocksRoomId,
      userId: input.teacher.userId,
      displayName: input.teacher.displayName,
      color: "#0f172a",
      role: "host",
    });
    await setVcActiveActivity({
      roomId: input.session.liveblocksRoomId,
      sessionId: input.session.id,
      classId: input.session.classId,
      actorUserId: input.teacher.userId,
      kind: "word_cards",
      joinCode: fromDb.joinCode,
      label: "Word cards",
      roundId: fromDb.id,
      activityRoomId: fromDb.liveblocksRoomId,
    });
    return {
      roundId: fromDb.id,
      roomId: fromDb.liveblocksRoomId,
      joinCode: fromDb.joinCode,
      vcSessionId: input.session.id,
      label: "Word cards",
      reused: true,
      participationMode: fromDb.participationMode,
      groupsAssigned: 0,
    };
  }

  throw new Error("New legacy word-card rounds have retired. Select an Activity Builder vocabulary activity.");
}
