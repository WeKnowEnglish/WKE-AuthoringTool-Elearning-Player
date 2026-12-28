import { Liveblocks } from "@liveblocks/node";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { parseLiveblocksAuthRequest } from "@/lib/board-game/liveblocks/auth-context";
import { getRoomProduct } from "@/lib/liveblocks/room-prefix";
import { assertLiveblocksSecret } from "@/lib/env/liveblocks-server";
import { withCollabServerTiming } from "@/lib/collab-diagnostics/server-timing";
import { authorizeVirtualClassroomRuntimeReader } from "@/lib/virtual-classroom/server/runtime-access";
import {
  VC_HOST_COOKIE,
  VC_MEMBER_COOKIE,
} from "@/lib/virtual-classroom/session-cookie";
import { getVirtualClassroomSessionById, getVirtualClassroomSessionByJoinCode } from "@/lib/virtual-classroom/server/session";
import { classroomSessionUsesNativeRealtime } from "@/lib/virtual-classroom/native-provider";
import { joinCodeFromVirtualClassroomRoom } from "@/lib/virtual-classroom/room-id";
import { parseDocumentRoomId } from "@/lib/document-activity/domain";
import { getDocumentRoundById } from "@/lib/document-activity/server/persistence";
import { authorizeClassroomActivity } from "@/lib/virtual-classroom/server/activity-access";
import { canAccessWhiteboardRoom } from "@/lib/whiteboard/liveblocks/auth-policy";
import {
  decodeWhiteboardPlayerToken,
  WHITEBOARD_HOST_COOKIE,
  WHITEBOARD_PLAYER_COOKIE,
} from "@/lib/whiteboard/liveblocks/host-cookie";
import {
  canAccessWordCardsRoom,
  decodeWordCardsPlayerToken,
  WORD_CARDS_PLAYER_COOKIE,
} from "@/lib/word-cards/liveblocks/host-cookie";

export async function POST(request: Request) {
  return withCollabServerTiming("liveblocks_auth", async (timer) => {
    let secret: string;
    try {
      secret = assertLiveblocksSecret();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Liveblocks is not configured.";
      return NextResponse.json({ error: message }, { status: 500 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const authRequest = parseLiveblocksAuthRequest(body);
    if (!authRequest) {
      return NextResponse.json({ error: "Invalid auth payload." }, { status: 400 });
    }

    timer.setContext({ roomId: authRequest.room, role: authRequest.role });

    const cookieStore = await timer.measure("auth", () => cookies());
    const product = getRoomProduct(authRequest.room);
    // Retired products must not mint room tokens, including for old bookmarks.
    if (product === "board-game" || product === "live-game") {
      return NextResponse.json({ error: "This activity has retired." }, { status: 403 });
    }

    let authorized = false;
    if (product === "virtual-classroom") {
      const hostCookie = cookieStore.get(VC_HOST_COOKIE)?.value ?? null;
      const memberCookie = cookieStore.get(VC_MEMBER_COOKIE)?.value ?? null;
      const joinCode = joinCodeFromVirtualClassroomRoom(authRequest.room);
      if (joinCode) {
        const session = await timer.measure("vc_session_lookup", () =>
          getVirtualClassroomSessionByJoinCode(joinCode),
        );
        if (session && !classroomSessionUsesNativeRealtime(session) && session.liveblocksRoomId === authRequest.room) {
          const reader = await authorizeVirtualClassroomRuntimeReader({ session, hostCookie, memberCookie });
          if (reader?.userId) {
            authorized = true;
            authRequest.userId = reader.userId;
            authRequest.displayName = reader.displayName ?? "Student";
            authRequest.role = reader.role === "host" ? "host" : "player";
            timer.setContext({ role: authRequest.role });
          }
        }
      }
    } else if (product === "whiteboard") {
      const hostCookie = cookieStore.get(WHITEBOARD_HOST_COOKIE)?.value ?? null;
      const playerCookie = cookieStore.get(WHITEBOARD_PLAYER_COOKIE)?.value ?? null;
      authorized = canAccessWhiteboardRoom({
        room: authRequest.room,
        role: authRequest.role,
        hostCookie,
        playerCookie,
      });
      const player = decodeWhiteboardPlayerToken(playerCookie);
      if (authorized && player?.roomId === authRequest.room) {
        authRequest.userId = player.userId;
        authRequest.displayName = player.displayName;
        authRequest.role = player.role;
        timer.setContext({ role: player.role });
      }
    } else if (product === "document") {
      const parsed = parseDocumentRoomId(authRequest.room);
      if (parsed) {
        const round = await getDocumentRoundById(parsed.roundId);
        const classroom = await getVirtualClassroomSessionById(parsed.vcSessionId);
        if (round && round.liveblocksRoomId === authRequest.room && round.sessionId === parsed.vcSessionId && classroom) {
          const reader = await authorizeClassroomActivity({ session: classroom, round });
          authorized = Boolean(reader);
          if (reader) {
            authRequest.userId = reader.userId;
            authRequest.displayName = reader.displayName;
            authRequest.role = reader.role === "host" ? "host" : "player";
            timer.setContext({ role: authRequest.role });
          }
        }
      }
    } else if (product === "word-cards") {
      const playerCookie = cookieStore.get(WORD_CARDS_PLAYER_COOKIE)?.value ?? null;
      authorized = canAccessWordCardsRoom({
        room: authRequest.room,
        playerCookie,
      });
      const player = decodeWordCardsPlayerToken(playerCookie);
      if (authorized && player?.roomId === authRequest.room) {
        authRequest.userId = player.userId;
        authRequest.displayName = player.displayName;
        authRequest.role = player.role;
        timer.setContext({ role: player.role });
      }
    }

    if (!authorized) {
      return NextResponse.json({ error: "Not authorized for this room." }, { status: 403 });
    }

    const { status, body: responseBody } = await timer.measure("liveblocks_authorize", async () => {
      const liveblocks = new Liveblocks({ secret });
      const session = liveblocks.prepareSession(authRequest.userId, {
        userInfo: {
          name: authRequest.displayName,
          role: authRequest.role,
        },
      });

      session.allow(
        authRequest.room,
        getRoomProduct(authRequest.room) === "live-game" ?
          ["room:read", "storage:read", "room:presence:write"]
        : session.FULL_ACCESS,
      );

      return session.authorize();
    });
    return new NextResponse(responseBody, { status });
  });
}
