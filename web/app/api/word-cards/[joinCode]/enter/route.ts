import { NextResponse } from "next/server";
import { legacyChildIsReadOnly, LEGACY_LIVE_ACTIVITY_MESSAGE } from "@/lib/virtual-classroom/legacy-live-tools";
import { authorizeClassroomActivity } from "@/lib/virtual-classroom/server/activity-access";
import { getVirtualClassroomSessionById } from "@/lib/virtual-classroom/server/session";
import {
  encodeWordCardsPlayerToken,
  WORD_CARDS_PLAYER_COOKIE,
} from "@/lib/word-cards/liveblocks/host-cookie";
import { ensureParticipantAndCard } from "@/lib/word-cards/server/commands";
import { getWordCardRoundByJoinCode } from "@/lib/word-cards/server/persistence";

type RouteContext = { params: Promise<{ joinCode: string }> };

export async function POST(request: Request, context: RouteContext) {
  const { joinCode: rawCode } = await context.params;
  const joinCode = rawCode.toUpperCase();
  const round = await getWordCardRoundByJoinCode(joinCode);
  if (!round) {
    return NextResponse.json({ error: "Word cards round not found." }, { status: 404 });
  }
  if (round.phase === "completed") {
    return NextResponse.json({ error: "This word cards activity has ended." }, { status: 410 });
  }

  const session = await getVirtualClassroomSessionById(round.sessionId);
  if (!session || session.status !== "active") {
    return NextResponse.json({ error: "Classroom session is not active." }, { status: 410 });
  }

  const participant = await authorizeClassroomActivity({session, round});
  if (!participant) return NextResponse.json({error:"Current signed-in classroom access is required."},{status:403});
  if (legacyChildIsReadOnly(session)) return NextResponse.json({error:LEGACY_LIVE_ACTIVITY_MESSAGE},{status:410});
  let body: { displayName?: string; userId?: string; color?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const role = participant.role === "host" ? "host" : "player";
  const { userId, displayName } = participant;
  const color = body.color?.trim() || (role === "host" ? "#0f172a" : "#0f766e");

  try {
    await ensureParticipantAndCard({
      roomId: round.liveblocksRoomId,
      userId,
      displayName,
      color,
      role,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not enter word cards.";
    return NextResponse.json({ error: message }, { status: 404 });
  }

  const playerToken = encodeWordCardsPlayerToken({
    roomId: round.liveblocksRoomId,
    joinCode: round.joinCode,
    userId,
    displayName,
    role,
  });

  const response = NextResponse.json({
    joinCode: round.joinCode,
    roundId: round.id,
    roomId: round.liveblocksRoomId,
    vcSessionId: session.id,
    classId: session.classId,
    phase: round.phase,
    userId,
    displayName,
    role,
  });

  response.cookies.set(WORD_CARDS_PLAYER_COOKIE, playerToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  return response;
}
