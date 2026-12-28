import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  VC_HOST_COOKIE,
  VC_MEMBER_COOKIE,
} from "@/lib/virtual-classroom/session-cookie";
import { authorizeVirtualClassroomRuntimeReader } from "@/lib/virtual-classroom/server/runtime-access";
import { getClassroomRuntimeSnapshot } from "@/lib/virtual-classroom/server/runtime-snapshot";
import { getVirtualClassroomSessionById } from "@/lib/virtual-classroom/server/session";
import { classroomRealtimeNativeShellAuthorityReady, classroomRealtimeNativeShellPilotEnabled } from "@/lib/classroom-realtime/shadow-mode";
import { withCollabServerTiming } from "@/lib/collab-diagnostics/server-timing";

/**
 * Recovery-only endpoint for the versioned Supabase runtime snapshot.
 * The native shell calls this after initial load and reconnect. The route
 * never exposes an ended classroom, even to a browser with an old cookie.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  return withCollabServerTiming("vc.runtime", async (timer) => {
  const { sessionId } = await context.params;
  timer.setContext({ activity: "classroom", sessionId });
  const session = await getVirtualClassroomSessionById(sessionId);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  if (session.status !== "active") {
    return NextResponse.json({ error: "This classroom has ended." }, { status: 410 });
  }
  timer.setContext({ classId: session.classId });

  const cookieStore = await cookies();
  const reader = await authorizeVirtualClassroomRuntimeReader({
    session,
    hostCookie: cookieStore.get(VC_HOST_COOKIE)?.value,
    memberCookie: cookieStore.get(VC_MEMBER_COOKIE)?.value,
  });
  if (!reader) return NextResponse.json({ error: "Not authorized for this classroom." }, { status: 403 });

  const nativeAuthorityReady = (Boolean(session.classId) || session.standaloneNativeRealtime === true) &&
    classroomRealtimeNativeShellAuthorityReady();
  if (session.standaloneNativeRealtime && (!nativeAuthorityReady || !classroomRealtimeNativeShellPilotEnabled())) {
    return NextResponse.json({ error: "Classroom recovery is unavailable. Please retry." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
  const readinessOnly = new URL(request.url).searchParams.get("readiness") === "1";

  if (readinessOnly && !nativeAuthorityReady) {
    return NextResponse.json(
      { nativeShellReady: false },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const snapshot = await getClassroomRuntimeSnapshot(session.id).catch(() => null);
  if (snapshot?.status === "ended") return NextResponse.json({ error: "This classroom has ended." }, { status: 410 });
  if (nativeAuthorityReady && !snapshot) {
    return NextResponse.json({ error: "Classroom recovery state is unavailable. Please retry." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
  if (readinessOnly) {
    return NextResponse.json(
      {
        nativeShellReady: nativeAuthorityReady && Boolean(snapshot),
        ...(nativeAuthorityReady && snapshot ? { snapshot } : {}),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
  if (!snapshot) {
    return NextResponse.json(
      { error: "Classroom runtime snapshot is not available yet." },
      { status: 503 },
    );
  }

  return NextResponse.json(
    { snapshot, role: reader.role, nativeShellReady: nativeAuthorityReady },
    { headers: { "Cache-Control": "private, no-store" } },
  );
  });
}
