import { sameOriginTrialRequest } from "@/lib/trial-classroom/policy";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { usesUnifiedClassroom } from "@/lib/virtual-classroom/room-policy";
import { createClassroomInk, inkCommand } from "@/lib/virtual-classroom/ink";
import { VC_HOST_COOKIE, VC_MEMBER_COOKIE } from "@/lib/virtual-classroom/session-cookie";
import { authorizeVirtualClassroomRuntimeReader } from "@/lib/virtual-classroom/server/runtime-access";
import { getClassroomRuntimeSnapshot, updateClassroomInk } from "@/lib/virtual-classroom/server/runtime-snapshot";
import { getVirtualClassroomSessionById } from "@/lib/virtual-classroom/server/session";

type Context = { params: Promise<{ sessionId: string }> };
function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function getAccess(context: Context) {
  const { sessionId } = await context.params;
  const session = await getVirtualClassroomSessionById(sessionId);
  if (!session || !usesUnifiedClassroom({
    study: process.env.NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT,
    media: process.env.NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA,
  })) return { error: reply({ error: "Drawing is unavailable in this room." }, 404) };
  const jar = await cookies();
  const participant = await authorizeVirtualClassroomRuntimeReader({
    session,
    hostCookie: jar.get(VC_HOST_COOKIE)?.value,
    memberCookie: jar.get(VC_MEMBER_COOKIE)?.value,
  });
  if (!participant?.userId) return { error: reply({ error: "Join this class to use drawing." }, 403) };
  return { sessionId, role: participant.role, userId: participant.userId };
}

export async function GET(_request: Request, context: Context) {
  const access = await getAccess(context);
  if (access.error) return access.error;
  const snapshot = await getClassroomRuntimeSnapshot(access.sessionId);
  if (!snapshot || snapshot.status !== "active") return reply({ error: "Class drawing is unavailable." }, 503);
  return reply({ ink: snapshot.ink ?? createClassroomInk(snapshot.learnStudentPensEnabled), version: snapshot.stateVersion });
}

export async function POST(request: Request, context: Context) {
  const {sessionId}=await context.params;
  if(sessionId.startsWith("vcs_trial_") && !sameOriginTrialRequest(request))return reply({error:"Invalid origin"},403);
  const command = inkCommand.safeParse(await request.json().catch(() => null));
  if (!command.success) return reply({ error: "Invalid drawing command." }, 400);
  const access = await getAccess(context);
  if (access.error) return access.error;
  const result = await updateClassroomInk({ ...access, command: command.data });
  return result.ok ? reply({ ink: result.ink, version: result.version }) : reply({ error: result.error }, result.status);
}
