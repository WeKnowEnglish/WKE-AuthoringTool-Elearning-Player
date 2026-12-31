import { sameOriginTrialRequest } from "@/lib/trial-classroom/policy";
import { NextResponse } from "next/server";
import { authorizeDailyMeetingToken } from "@/lib/daily/authorize-token";
import { computeMeetingTokenExpUnix } from "@/lib/daily/join-window";
import { allowDailyTokenRequest } from "@/lib/daily/rate-limit";
import {
  getOrCreateDailyRoomForSession,
  getVirtualClassroomSessionWithDaily,
} from "@/lib/daily/session-room";
import { createDailyMeetingToken } from "@/lib/daily/tokens";
import { DailyApiError, DailyConfigError } from "@/lib/daily/types";
import { isDailyEnabled } from "@/lib/env/daily-server";
import { usesUnifiedClassroom } from "@/lib/virtual-classroom/room-policy";
import { withCollabServerTiming } from "@/lib/collab-diagnostics/server-timing";

type RouteContext = { params: Promise<{ sessionId: string }> };

/** Issue a short-lived Daily meeting token for an authorized VC participant. */
export async function POST(request: Request, context: RouteContext) {
  return withCollabServerTiming("vc.daily_token", async (timer) => {
  const { sessionId } = await context.params;
  if (sessionId.startsWith("vcs_trial_") && !sameOriginTrialRequest(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  if (sessionId.startsWith("vcs_trial_")) {
    const { trialMediaToken } = await import("@/lib/trial-classroom/media");
    return trialMediaToken(request,sessionId).catch(()=>NextResponse.json({error:"Trial video is temporarily unavailable. Please retry.",code:"daily_api_error"},{status:503}));
  }
  timer.setContext({ activity: "classroom", sessionId });
  if (!isDailyEnabled()) {
    return NextResponse.json(
      { error: "Daily video is not enabled.", code: "daily_disabled" },
      { status: 503 },
    );
  }

  const session = await timer.measure("session_lookup", () =>
    getVirtualClassroomSessionWithDaily(sessionId),
  );
  if (!session) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const auth = await timer.measure("participant_authorization", () =>
    authorizeDailyMeetingToken(session),
  );
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.message, code: auth.code },
      { status: auth.status },
    );
  }

  if (!(await timer.measure("rate_limit", () => allowDailyTokenRequest(auth.userId, sessionId)))) {
    return NextResponse.json(
      {
        error: "Too many video token requests. Try again shortly.",
        code: "rate_limited",
      },
      { status: 429 },
    );
  }

  try {
    // This affects the lobby and media choices only; account/session access was
    // verified above. A returning browser never supplies an identity or token.
    const body = await request.json().catch(() => null) as { resume?: boolean; audioOff?: boolean; videoOff?: boolean } | null;
    const resume = body?.resume === true ? {
      audioOff: body.audioOff !== false,
      videoOff: body.videoOff !== false,
    } : undefined;
    let roomName = session.dailyRoomName;
    let roomUrl = session.dailyRoomUrl;
    let roomExpiresAt = session.dailyRoomExpiresAt;

    if (!roomName || !roomUrl) {
      if (auth.role !== "teacher") {
        return NextResponse.json(
          { error: "Video room is not ready yet.", code: "room_missing" },
          { status: 404 },
        );
      }
      const room = await timer.measure("room_ensure", () =>
        getOrCreateDailyRoomForSession(sessionId),
      );
      if (!room) {
        return NextResponse.json(
          {
            error: "Daily video is not configured.",
            code: "daily_not_configured",
          },
          { status: 503 },
        );
      }
      roomName = room.name;
      roomUrl = room.url;
      roomExpiresAt = room.expiresAt;
    }

    const exp = computeMeetingTokenExpUnix({
      roomExpiresAt,
      sessionEnded: session.status === "ended" || Boolean(session.endedAt),
    });
    const customMedia = usesUnifiedClassroom({
      study: process.env.NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT,
      media: process.env.NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA,
    });
    const token = await timer.measure("daily_api_token", () =>
      createDailyMeetingToken({
        roomName,
        roomUrl,
        userId: auth.userId,
        userName: auth.displayName,
        role: auth.role,
        exp,
        resume: resume ?? (customMedia ? { audioOff: true, videoOff: false } : undefined),
      }),
    );

    return NextResponse.json({
      token: token.token,
      roomName: token.roomName,
      roomUrl: token.roomUrl,
      exp: token.exp,
      role: token.role,
      ...(customMedia ? {
        customMedia: {
          teacherId: session.createdBy,
          recording: session.recordingEnabled,
          transcribing: session.transcriptionEnabled,
        },
      } : {}),
    });
  } catch (error) {
    if (error instanceof DailyConfigError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      );
    }
    if (error instanceof DailyApiError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    const message =
      error instanceof Error ? error.message : "Could not issue token.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
  });
}
