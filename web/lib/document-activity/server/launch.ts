import "server-only";

import { getActiveDocumentRoundForSession } from "@/lib/document-activity/server/persistence";
import { ensureParticipantAndDocument } from "@/lib/document-activity/server/commands";
import type { DocumentGroupSubmitPolicy } from "@/lib/document-activity/domain";
import { legacyChildIsReadOnly, LEGACY_LIVE_ACTIVITY_MESSAGE } from "@/lib/virtual-classroom/legacy-live-tools";
import { setVcActiveActivity } from "@/lib/virtual-classroom/server/liveblocks-session";
import type { VirtualClassroomSessionRecord } from "@/lib/virtual-classroom/domain";
import type {
  DocumentParticipationMode,
  DocumentTemplateType,
} from "@/lib/document-activity/types";

export type LaunchDocumentResult = {
  roundId: string;
  roomId: string;
  vcSessionId: string;
  joinCode: string;
  label: string;
  reused: boolean;
  participationMode: DocumentParticipationMode;
  groupsAssigned: number;
};

export async function launchDocumentRound(input: {
  session: VirtualClassroomSessionRecord;
  teacher: { userId: string; displayName: string };
  title?: string;
  instructions?: string;
  successCriteria?: string;
  stimulus?: string;
  templateType?: DocumentTemplateType;
  participationMode?: DocumentParticipationMode;
  groupSubmitPolicy?: DocumentGroupSubmitPolicy;
  timerMinutes?: number;
  wordBank?: string[];
  sentenceStarters?: string[];
}): Promise<LaunchDocumentResult> {
  if (input.session.status !== "active" || input.session.createdBy !== input.teacher.userId) {
    throw new Error("Current classroom host access is required.");
  }
  if (legacyChildIsReadOnly(input.session)) throw new Error(LEGACY_LIVE_ACTIVITY_MESSAGE);
  const fromDb = await getActiveDocumentRoundForSession(input.session.id);
  if (fromDb) {
    if (fromDb.createdBy !== input.teacher.userId) throw new Error("This activity belongs to another teacher.");
    await ensureParticipantAndDocument({ roomId: fromDb.liveblocksRoomId,
      userId: input.teacher.userId, displayName: input.teacher.displayName, color: "#0f172a", role: "host" });
    await setVcActiveActivity({
      roomId: input.session.liveblocksRoomId,
      sessionId: input.session.id,
      classId: input.session.classId,
      actorUserId: input.teacher.userId,
      kind: "document",
      joinCode: fromDb.id,
      label: "Document activity",
      roundId: fromDb.id,
      activityRoomId: fromDb.liveblocksRoomId,
    });
    return {
      roundId: fromDb.id,
      roomId: fromDb.liveblocksRoomId,
      vcSessionId: input.session.id,
      joinCode: fromDb.id,
      label: "Document activity",
      reused: true,
      participationMode: fromDb.participationMode,
      groupsAssigned: 0,
    };
  }

  throw new Error("New legacy document rounds have retired. Open a Shared document in the classroom.");
}
