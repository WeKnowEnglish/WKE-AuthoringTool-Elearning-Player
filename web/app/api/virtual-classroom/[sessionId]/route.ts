import { authorizeVirtualClassroomRuntimeReader } from "@/lib/virtual-classroom/server/runtime-access";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  vcHostMatchesJoinCode,
  VC_HOST_COOKIE,
  VC_MEMBER_COOKIE,
} from "@/lib/virtual-classroom/session-cookie";
import { finalizeVirtualClassroomSessionClose } from "@/lib/virtual-classroom/server/close-session";
import {
  getVirtualClassroomSessionById,
} from "@/lib/virtual-classroom/server/session";
import { requireVirtualClassroomSessionHost } from "@/lib/virtual-classroom/server/access";

type RouteContext = { params: Promise<{ sessionId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { sessionId } = await context.params;
  const session = await getVirtualClassroomSessionById(sessionId);
  if (!session) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const cookieStore = await cookies();
  const reader = await authorizeVirtualClassroomRuntimeReader({
    session, hostCookie: cookieStore.get(VC_HOST_COOKIE)?.value, memberCookie: cookieStore.get(VC_MEMBER_COOKIE)?.value, allowEndedMetadata: true
  });
  if (!reader) return NextResponse.json({ error: "Not authorized." }, { status: 403 });

  return NextResponse.json({
    sessionId: session.id,
    joinCode: session.joinCode,
    roomId: session.liveblocksRoomId,
    classId: session.classId,
    classLessonId: session.classLessonId,
    title: session.title,
    status: session.status,
    endedAt: session.endedAt,
  });
}

export async function POST(request: Request, context: RouteContext) {
  const { sessionId } = await context.params;
  const session = await getVirtualClassroomSessionById(sessionId);
  if (!session) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  if (session.trialNative) {
    const { sameOriginTrialRequest } = await import("@/lib/trial-classroom/policy");
    const { requireTrialHost, getTrial, transitionTrial } = await import("@/lib/trial-classroom/server");
    if (!sameOriginTrialRequest(request)) return NextResponse.json({error:"Invalid origin"},{status:403});
    try {
      const host = await requireTrialHost();
      const trial = await getTrial(sessionId);
      const body = await request.json();
      if (!trial || trial.host_id !== host.userId || body.type !== "END_SESSION") return NextResponse.json({error:"Denied"},{status:403});
      const clean = await transitionTrial(trial,"end");
      return NextResponse.json({ok:true,ended:true,mediaCleanupPending:!clean});
    } catch { return NextResponse.json({error:"Could not end trial. Retry."},{status:503}); }
  }
  if (!session.standaloneNativeRealtime && !session.classLinkedNativeRealtime) return NextResponse.json({error:"Historical classroom is read-only."},{status:410});
  let body: { type?: string } = {};
  try {
    body = (await request.json()) as { type?: string };
  } catch {
    body = {};
  }

  if (body.type !== "END_SESSION") {
    return NextResponse.json({ error: "Unknown command." }, { status: 400 });
  }

  let teacher: { userId: string; displayName: string };
  try {
    teacher = await requireVirtualClassroomSessionHost(session);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unauthorized";
    return NextResponse.json({ error: message }, { status: 403 });
  }

  const cookieStore = await cookies();
  if (!vcHostMatchesJoinCode(cookieStore.get(VC_HOST_COOKIE)?.value, session.joinCode)) {
    return NextResponse.json({ error: "Host cookie required to end session." }, { status: 403 });
  }

  if (session.status === "ended") {
    return NextResponse.json({ ok: true, alreadyEnded: true });
  }

  try {
    await finalizeVirtualClassroomSessionClose(session, teacher.userId);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not end session.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const response = NextResponse.json({ ok: true, ended: true });
  response.cookies.set(VC_HOST_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  response.cookies.set(VC_MEMBER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
