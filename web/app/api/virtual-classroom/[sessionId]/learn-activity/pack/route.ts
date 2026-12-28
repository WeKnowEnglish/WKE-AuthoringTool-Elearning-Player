import { authorizeVirtualClassroomRuntimeReader } from "@/lib/virtual-classroom/server/runtime-access";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { classroomRealtimeNativeShellPilotEnabled, classroomRealtimeNativeShellAuthorityReady } from "@/lib/classroom-realtime/shadow-mode";
import { getClassroomRuntimeSnapshot } from "@/lib/virtual-classroom/server/runtime-snapshot";
import { getStudioActivityById } from "@/lib/studio-activities/load";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import {
  VC_HOST_COOKIE,
  VC_MEMBER_COOKIE,
} from "@/lib/virtual-classroom/session-cookie";
import { normalizeVirtualClassroomLearnActivity } from "@/lib/virtual-classroom/runtime-contract";
import { getVirtualClassroomSessionById } from "@/lib/virtual-classroom/server/session";

type RouteContext = { params: Promise<{ sessionId: string }> };

/**
 * Session members load the pack for the shared Learn activity stage.
 * Auth: current signed-in host or admitted member for this session.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { sessionId } = await context.params;
  const session = await getVirtualClassroomSessionById(sessionId);
  if (!session) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const cookieStore = await cookies();
  const reader = await authorizeVirtualClassroomRuntimeReader({
    session, hostCookie: cookieStore.get(VC_HOST_COOKIE)?.value, memberCookie: cookieStore.get(VC_MEMBER_COOKIE)?.value
  });
  if (!reader) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  try {
    const nativeReady = classroomRealtimeNativeShellPilotEnabled() && classroomRealtimeNativeShellAuthorityReady();
    if (session.standaloneNativeRealtime && !nativeReady) {
      return NextResponse.json({ error: "Classroom recovery is unavailable. Please retry." }, { status: 503 });
    }
    const native = (Boolean(session.classId) || session.standaloneNativeRealtime === true) && nativeReady;
    let learnActivity;
    if (native) {
      // The native room commits Learn navigation to the durable snapshot.
      // A delayed or missing snapshot must not silently read a legacy room.
      const snapshot = await getClassroomRuntimeSnapshot(session.id);
      if (!snapshot) return NextResponse.json({ error: "Classroom recovery state is unavailable. Please retry." }, { status: 503 });
      if (snapshot.status === "ended") return NextResponse.json({ error: "This classroom has ended." }, { status: 410 });
      learnActivity = snapshot.learnStage === "activity" ? normalizeVirtualClassroomLearnActivity(snapshot.learnActivity) : null;
    } else {
      // Existing compatibility sessions still use their old runtime until
      // standalone membership and the provider cutover are reviewed.
      const { getLiveblocksServerClient } = await import("@/lib/live-game/server/liveblocks-client");
      const liveblocks = getLiveblocksServerClient();
      const storage = (await liveblocks.getStorageDocument(
        session.liveblocksRoomId,
        "json",
      )) as { runtime?: { learnActivity?: unknown } };
      learnActivity = normalizeVirtualClassroomLearnActivity(storage?.runtime?.learnActivity);
    }
    if (!learnActivity) {
      return NextResponse.json(
        { error: "No activity is shared on the Learn stage yet." },
        { status: 404 },
      );
    }

    const supabase = createServiceRoleSupabase();
    if (!supabase) {
      return NextResponse.json(
        { error: "Server is not configured to load activity packs." },
        { status: 503 },
      );
    }
    const activity = await getStudioActivityById(supabase, learnActivity.activityId, {
      includePack: true,
    });
    if (!activity || activity.pack == null) {
      return NextResponse.json(
        { error: "Activity pack not found. It may have been deleted." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      activityId: activity.id,
      title: learnActivity.title || activity.title,
      format: activity.format,
      playPath: learnActivity.playPath || activity.playPath,
      pack: activity.pack,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Could not load activity pack.",
      },
      { status: 500 },
    );
  }
}
