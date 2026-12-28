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
  queueClassroomRuntimeSnapshotSync,
} from "@/lib/virtual-classroom/server/runtime-snapshot";
import {
  broadcastClassroomRealtimeEvent,
  broadcastClassroomRuntimeUpdate,
} from "@/lib/classroom-realtime/server/broadcast";
import { snapshotEvent } from "@/lib/classroom-realtime/events";
import type { ClassroomRuntimePatch } from "@/lib/classroom-realtime/types";
import {
  classroomRealtimeAuthorityPilotEnabled,
  classroomRealtimeParticipantRegistryPilotEnabled,
  classroomRealtimeStatusPilotEnabled,
  classroomRealtimeToolAuthorityPilotEnabled,
} from "@/lib/classroom-realtime/shadow-mode";
import { legacyChildIsReadOnly, LEGACY_LIVE_ACTIVITY_MESSAGE } from "@/lib/virtual-classroom/legacy-live-tools";
import { classroomSessionUsesNativeRealtime } from "@/lib/virtual-classroom/native-provider";
import { listActiveClassroomStudentIds } from "@/lib/virtual-classroom/server/participant-registry";
import { withCollabServerTiming } from "@/lib/collab-diagnostics/server-timing";

type RouteContext = { params: Promise<{ sessionId: string }> };

function livePatchForCommand(command: VcToolCommand): ClassroomRuntimePatch | null {
  switch (command.type) {
    case "SET_UI_MODE":
      return { uiMode: command.mode === "meeting" ? "meeting" : "learn" };
    case "SET_LEARN_STAGE":
      return {
        learnStage:
          command.stage === "activity" || command.stage === "presentation"
            ? command.stage
            : "whiteboard",
      };
    case "SET_LEARN_ACTIVITY":
      return { learnActivity: command.activity };
    case "SET_LEARN_PRESENTATION":
      return {
        learnPresentation: command.presentation,
        ...(command.presentation ? { learnStage: "presentation" as const } : {}),
      };
    case "SET_LEARN_STUDENT_PENS":
      return { learnStudentPensEnabled: command.enabled !== false };
    case "SET_ANNOUNCEMENT":
      return { announcement: command.message?.trim().slice(0, 280) || null };
    default:
      return null;
  }
}

export async function POST(request: Request, context: RouteContext) {
  return withCollabServerTiming("vc.tools", async (timer) => {
  const { sessionId } = await context.params;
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

  let command: VcToolCommand;
  try {
    command = (await request.json()) as VcToolCommand;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!command?.type) {
    return NextResponse.json({ error: "Command type required." }, { status: 400 });
  }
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
  const native = classroomSessionUsesNativeRealtime(session);
  if (
    (native || classroomRealtimeParticipantRegistryPilotEnabled()) &&
    (session.classId || session.standaloneNativeRealtime) &&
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
      // Empty can mean a just-joined participant has not written attendance yet;
      // retain Liveblocks as the safe fallback until the registry is populated.
      if (ids.length || native) activeStudentIds = ids;
    } catch {
      if (native) return NextResponse.json({ error: "Classroom roster is unavailable. Please retry." }, { status: 503 });
      // Retain Liveblocks fallback.
    }
  }

  const authorityKind = classroomRuntimeCommandAuthorityKind(command);
  const authorityEnabled = (native ? authorityKind !== null : Boolean(session.classId) && (
    (authorityKind === "control" && classroomRealtimeAuthorityPilotEnabled()) ||
    (authorityKind === "tool" && classroomRealtimeToolAuthorityPilotEnabled())
  )) && (!classroomRuntimeCommandRequiresRoster(command) || activeStudentIds !== undefined);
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
        native ? Promise.resolve() : import("@/lib/virtual-classroom/server/runtime-mirror").then(({ mirrorVcRuntimePatchToLiveblocks }) => mirrorVcRuntimePatchToLiveblocks({
          roomId: session.liveblocksRoomId,
          patch: authorityResult.patch,
        })),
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
      compatibilityMirror: native ? "disabled" : "scheduled",
    });
  }

  if (native) return NextResponse.json({ error: "This command is unavailable in this classroom." }, { status: 400 });

  const { applyVcToolCommand } = await import("@/lib/virtual-classroom/server/tools");
  const result = await timer.measure("liveblocks_command", () =>
    applyVcToolCommand({
      roomId: session.liveblocksRoomId,
      sessionId: session.id,
      command,
      actorUserId,
      activeStudentIds,
    }),
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  // The visible Liveblocks mutation has already completed. Mirror it after the
  // response so the teacher is never kept waiting on a second provider during
  // the shadow pilot. Student status joins the durable path only when its
  // independently reversible pilot is enabled.
  if (command.type !== "SET_OWN_STATUS" || classroomRealtimeStatusPilotEnabled()) {
    const mirrorActorId = actorUserId ?? "system";
    const commandPatch = livePatchForCommand(command);
    const livePatch: ClassroomRuntimePatch | null = result.changedTools
      ? { ...(commandPatch ?? {}), tools: result.changedTools }
      : commandPatch;
    after(async () => {
      await Promise.all([
        livePatch
          ? broadcastClassroomRealtimeEvent({
              type: "runtime:patch",
              sessionId: session.id,
              patch: livePatch,
              sentAt: Date.now(),
            })
          : Promise.resolve(false),
        queueClassroomRuntimeSnapshotSync({
          sessionId: session.id,
          roomId: session.liveblocksRoomId,
          actorUserId: mirrorActorId,
        }),
      ]);
    });
  }
  return NextResponse.json({
    ok: true,
    detail: result.detail,
    authority: "liveblocks",
  });
  });
}
