import { Liveblocks } from "@liveblocks/node";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { legacyChildIsReadOnly, legacyLiveToolsDisabled } from "@/lib/virtual-classroom/legacy-live-tools";
import { oldWhiteboardIsReadOnly, lookupOldWhiteboardRound } from "@/lib/whiteboard/server/legacy-round-access";
import { sessionIdFromWhiteboardRoom } from "@/lib/whiteboard/liveblocks/room-id";
import { getWordCardRoundByJoinCode } from "@/lib/word-cards/server/persistence";
import { parseWordCardsRoomId } from "@/lib/activity-runtime/activity-types";
import { createClient } from "@/lib/supabase/server";
import { getAppRole } from "@/lib/auth/roles";
import { requireWhiteboardStudent, requireWhiteboardTeacher } from "@/lib/whiteboard/product/access";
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


export async function POST(request: Request) {
  return withCollabServerTiming("liveblocks_auth", async (timer) => {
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

    // The preview-wide child switch never disables the unrelated outer legacy room,
    // so a teacher may still close or finish a previously active classroom.
    if (legacyLiveToolsDisabled() && ["whiteboard","document","word-cards"].includes(product)) {
      return NextResponse.json({error:"This older activity is read-only."},{status:403});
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
      const code = sessionIdFromWhiteboardRoom(authRequest.room);
      if (code && !(await oldWhiteboardIsReadOnly(code))) {
        const round = await lookupOldWhiteboardRound(code);
        const current = await createClient();
        const {data:{user}} = await current.auth.getUser();
        const role = getAppRole(user);
        const hostCookie = cookieStore.get(WHITEBOARD_HOST_COOKIE)?.value ?? null;
        const playerCookie = cookieStore.get(WHITEBOARD_PLAYER_COOKIE)?.value ?? null;
        const player = decodeWhiteboardPlayerToken(playerCookie);
        if(round && user?.id && role && canAccessWhiteboardRoom({room:authRequest.room,role:authRequest.role,hostCookie,playerCookie})) {
          try {
            if(role === "teacher" && round.host_user_id === user.id) {
              if (round.class_id) await requireWhiteboardTeacher(String(round.class_id));
              authorized=true;
              authRequest.userId=user.id;authRequest.role="host";
              authRequest.displayName=String(user.user_metadata?.display_name ?? "Teacher");
            } else if(role === "student" && round.class_id && player?.userId===user.id && player.role==="player") {
              const enrolled=await requireWhiteboardStudent(String(round.class_id));
              authorized=enrolled.userId===user.id;
              authRequest.userId=user.id;authRequest.role="player";authRequest.displayName=enrolled.displayName;
            }
          } catch { authorized=false; }
        }
      }
    } else if (product === "document") {
      const parsed = parseDocumentRoomId(authRequest.room);
      if (parsed) {
        const round = await getDocumentRoundById(parsed.roundId);
        const classroom = await getVirtualClassroomSessionById(parsed.vcSessionId);
        if (round && round.liveblocksRoomId === authRequest.room && round.sessionId === parsed.vcSessionId && classroom && !legacyChildIsReadOnly(classroom)) {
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
      const parsed = parseWordCardsRoomId(authRequest.room);
      const round = parsed ? await getWordCardRoundByJoinCode(parsed.joinCode) : null;
      const classroom = round ? await getVirtualClassroomSessionById(round.sessionId) : null;
      if (round && round.liveblocksRoomId===authRequest.room && classroom && !legacyChildIsReadOnly(classroom)) {
        const reader=await authorizeClassroomActivity({session:classroom,round});
        if(reader) {
          authorized=true; authRequest.userId=reader.userId;
          authRequest.role=reader.role==="host"?"host":"player";
          authRequest.displayName=reader.displayName;
        }
      }
    }

    if (!authorized) {
      return NextResponse.json({ error: "Not authorized for this room." }, { status: 403 });
    }

    let secret: string;
    try {
      secret = assertLiveblocksSecret();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Liveblocks is not configured.";
      return NextResponse.json({ error: message }, { status: 500 });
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
