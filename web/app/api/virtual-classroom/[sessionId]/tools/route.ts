import { sameOriginTrialRequest } from "@/lib/trial-classroom/policy";
import { cookies } from "next/headers";
import { after } from "next/server";
import { NextResponse } from "next/server";
import {
  VC_HOST_COOKIE,
  VC_MEMBER_COOKIE,
} from "@/lib/virtual-classroom/session-cookie";
import { getVirtualClassroomSessionById } from "@/lib/virtual-classroom/server/session";
import {
  VC_MEMBER_TOOL_TYPES,
  type VcToolCommand,
} from "@/lib/virtual-classroom/tool-command";
import { authorizeVirtualClassroomRuntimeReader } from "@/lib/virtual-classroom/server/runtime-access";
import {
  applyClassroomRuntimeCommand,
  classroomRuntimeCommandAuthorityKind,
  classroomRuntimeCommandRequiresRoster,
} from "@/lib/virtual-classroom/server/runtime-snapshot";
import {
  broadcastClassroomRealtimeEvent,
  broadcastClassroomRuntimeUpdate,
} from "@/lib/classroom-realtime/server/broadcast";
import { snapshotEvent } from "@/lib/classroom-realtime/events";
import { legacyChildIsReadOnly, LEGACY_LIVE_ACTIVITY_MESSAGE } from "@/lib/virtual-classroom/legacy-live-tools";
import { classroomSessionUsesNativeRealtime } from "@/lib/virtual-classroom/native-provider";
import { listActiveClassroomStudentIds } from "@/lib/virtual-classroom/server/participant-registry";
import { withCollabServerTiming } from "@/lib/collab-diagnostics/server-timing";

type RouteContext = { params: Promise<{ sessionId: string }> };

export async function POST(request: Request, context: RouteContext) {
  return withCollabServerTiming("vc.tools", async (timer) => {
  const { sessionId } = await context.params;
  if (sessionId.startsWith("vcs_trial_") && !sameOriginTrialRequest(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  timer.setContext({ activity: "classroom", sessionId });
  const session = await timer.measure("session_lookup", () =>
    getVirtualClassroomSessionById(sessionId),
  );
  if (!session) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  if (session.status !== "active") {
    return NextResponse.json({ error: "Session has ended." }, { status: 410 });
  }

  if (!classroomSessionUsesNativeRealtime(session)) return NextResponse.json({error:"Historical classroom is read-only."},{status:410});
  let command: VcToolCommand;
  try {
    command = (await request.json()) as VcToolCommand;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!command?.type) {
    return NextResponse.json({ error: "Command type required." }, { status: 400 });
  }
  if(session.trialNative&&!classroomRuntimeCommandAuthorityKind(command))return NextResponse.json({error:"Unsupported trial command"},{status:400});
  timer.setContext({ commandType: command.type, classId: session.classId });

  const cookieStore = await cookies();
  const reader = await timer.measure("current_account_authorization", () => authorizeVirtualClassroomRuntimeReader({
    session, hostCookie: cookieStore.get(VC_HOST_COOKIE)?.value, memberCookie: cookieStore.get(VC_MEMBER_COOKIE)?.value,
  }));
  if (!reader?.userId) return NextResponse.json({ error: "Sign in and join the classroom first." }, { status: 403 });
  const isHost = reader.role === "host";
  const actorUserId = reader.userId;
  if (VC_MEMBER_TOOL_TYPES.has(command.type)) {
    if (command.type === "SET_OWN_STATUS" && !isHost) command = { ...command, studentId: actorUserId };
  } else if (!isHost) {
    return NextResponse.json({ error: "Host only." }, { status: 403 });
  }

  if (legacyChildIsReadOnly(session) && ["SEND_GROUPS_TO_WHITEBOARD","SEND_GROUPS_TO_DOCUMENT","SEND_GROUPS_TO_WORD_CARDS"].includes(command.type)) {
    return NextResponse.json({error:LEGACY_LIVE_ACTIVITY_MESSAGE},{status:410});
  }
  let activeStudentIds: string[] | undefined;
  const standaloneNative = session.standaloneNativeRealtime === true;
  if (
    (session.trialNative || session.classId || session.standaloneNativeRealtime) &&
    !VC_MEMBER_TOOL_TYPES.has(command.type) &&
    classroomRuntimeCommandRequiresRoster(command)
  ) {
    try {
      let ids = await timer.measure("participant_roster", () =>
        listActiveClassroomStudentIds(session.id),
      );
      if (standaloneNative) {
        const { hasNativeStandaloneMember } = await import("@/lib/virtual-classroom/server/standalone-membership");
        const current = await Promise.all(ids.map(async id => (await hasNativeStandaloneMember(session.id,id)) ? id : null));
        ids = current.filter((id): id is string => id !== null);
      }
      activeStudentIds = ids;
    } catch {
      return NextResponse.json({ error: "Classroom roster is unavailable. Please retry." }, { status: 503 });
    }
  }

  const authorityKind = classroomRuntimeCommandAuthorityKind(command);
  const authorityEnabled = authorityKind !== null && (!classroomRuntimeCommandRequiresRoster(command) || activeStudentIds !== undefined);
  const authorityResult = authorityEnabled
    ? await timer.measure("runtime_write", () =>
        applyClassroomRuntimeCommand({
          sessionId: session.id,
          command,
          actorUserId: actorUserId ?? "system",
          activeStudentIds,
        }),
      )
    : { handled: false as const };
  if (authorityResult.handled && !authorityResult.ok) {
    return NextResponse.json({ error: authorityResult.error }, { status: 503 });
  }

  if (authorityResult.handled) {
    after(async () => {
      await Promise.all([
        authorityResult.changed.length
          ? broadcastClassroomRealtimeEvent({
              type: "runtime:patch",
              sessionId: session.id,
              stateVersion: authorityResult.snapshot.stateVersion,
              patch: authorityResult.patch,
              sentAt: Date.now(),
            })
          : Promise.resolve(false),
        authorityResult.changed.length
          ? broadcastClassroomRuntimeUpdate(
              snapshotEvent(authorityResult.snapshot, authorityResult.changed),
            )
          : Promise.resolve(false),
      ]);
    });
    return NextResponse.json({
      ok: true,
      authority: "supabase",
      compatibilityMirror: "disabled",
    });
  }

  return NextResponse.json({ error: "This command is unavailable in this classroom." }, { status: 400 });
  });
}
