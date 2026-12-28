import { NextResponse } from "next/server";
import { legacyChildIsReadOnly, LEGACY_LIVE_ACTIVITY_MESSAGE } from "@/lib/virtual-classroom/legacy-live-tools";
import { authorizeClassroomActivity } from "@/lib/virtual-classroom/server/activity-access";
import { setVcActiveActivity } from "@/lib/virtual-classroom/server/liveblocks-session";
import { getVirtualClassroomSessionById } from "@/lib/virtual-classroom/server/session";
import {
  applyWordCardsStudentCommand,
  applyWordCardsTeacherCommand,
  type WordCardsStudentCommand,
  type WordCardsTeacherCommand,
} from "@/lib/word-cards/server/commands";
import { getWordCardRoundByJoinCode } from "@/lib/word-cards/server/persistence";

type RouteContext = { params: Promise<{ joinCode: string }> };

const TEACHER_TYPES = new Set([
  "OPEN",
  "ASSIGN_GROUPS",
  "COLLECT",
  "RETURN",
  "REVISE",
  "APPROVE_CARD",
  "EDIT_CARD",
  "SHOW",
  "COMPARE",
  "CLEAR_SHOW",
  "CLEAR_COMPARE",
  "SET_REVIEW_TASK",
  "REVEAL_RESULTS",
  "START_PLAY",
  "NEXT_PLAY_ITEM",
  "LOCK_PLAY_ANSWERS",
  "REVEAL_PLAY_RESULTS",
  "END_PLAY",
  "COMPLETE",
]);
const STUDENT_TYPES = new Set([
  "SUBMIT",
  "SELECT_PLAY_ANSWER",
  "SUBMIT_REVIEW",
  "SET_READY",
]);

export async function POST(request: Request, context: RouteContext) {
  const { joinCode: rawCode } = await context.params;
  const joinCode = rawCode.toUpperCase();
  const round = await getWordCardRoundByJoinCode(joinCode);
  if (!round) {
    return NextResponse.json({ error: "Word cards round not found." }, { status: 404 });
  }

  const session = await getVirtualClassroomSessionById(round.sessionId);
  if (!session) {
    return NextResponse.json({ error: "Classroom not found." }, { status: 404 });
  }

  const participant = await authorizeClassroomActivity({ session, round });
  if (!participant) return NextResponse.json({error:"Current signed-in classroom access is required."},{status:403});
  if (legacyChildIsReadOnly(session)) return NextResponse.json({error:LEGACY_LIVE_ACTIVITY_MESSAGE},{status:410});
  const isHost = participant.role === "host";
  let body: { type?: string };
  try {
    body = (await request.json()) as { type?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body?.type) {
    return NextResponse.json({ error: "Missing command type." }, { status: 400 });
  }

  try {
    if (TEACHER_TYPES.has(body.type)) {
      if (!isHost) {
        return NextResponse.json({ error: "Teacher only." }, { status: 403 });
      }
      const result = await applyWordCardsTeacherCommand({
        roomId: round.liveblocksRoomId,
        roundId: round.id,
        sessionId: session.id,
        hostUserId: participant.userId,
        command: body as WordCardsTeacherCommand,
      });

      if (body.type === "COMPLETE") {
        await setVcActiveActivity({
          roomId: session.liveblocksRoomId,
          sessionId: session.id,
          actorUserId: round.createdBy,
          kind: null,
          joinCode: null,
          label: null,
          roundId: null,
          activityRoomId: null,
        }).catch(() => undefined);
      }

      return NextResponse.json({ ok: true, phase: result.phase });
    }

    if (STUDENT_TYPES.has(body.type)) {
      if (participant.role !== "member") return NextResponse.json({error:"Students submit their own cards."},{status:403});
      const userId = participant.userId;
      const result = await applyWordCardsStudentCommand({
        roomId: round.liveblocksRoomId,
        roundId: round.id,
        userId,
        command: body as WordCardsStudentCommand,
      });
      return NextResponse.json({ ok: true, status: result.status });
    }

    return NextResponse.json({ error: "Unsupported command." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Command failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
