import { trustedTrialEnvironment } from "@/lib/trial-classroom/environment";
import { isPrivateTrialDailyRoom } from "@/lib/trial-classroom/legacy-guard";
import "server-only";

import {
  findSessionIdByDailyRoomName,
  recordVerifiedAttendanceJoin,
  recordVerifiedAttendanceLeave,
} from "@/lib/daily/attendance";
import { logDaily } from "@/lib/daily/log";
import {
  createProcessingRecordingRow,
  markLatestRecordingFailed,
  persistReadyRecording,
} from "@/lib/daily/recording";
import {
  createProcessingTranscriptRow,
  markLatestProcessingFailed,
  persistReadyTranscript,
} from "@/lib/daily/transcription";
import {
  dailyRoleFromWebhook,
  DAILY_RECORDING_WEBHOOK_TYPES,
  DAILY_TRANSCRIPT_WEBHOOK_TYPES,
  parseDailyWebhookEnvelope,
  parseParticipantPayload,
  parseRecordingPayload,
  parseTranscriptPayload,
} from "@/lib/daily/webhook-events";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";

export type ProcessDailyWebhookResult = {
  ok: true;
  status: "processed" | "ignored" | "duplicate";
  eventType?: string;
  sessionId?: string | null;
};

async function claimWebhookEvent(input: {
  eventId: string;
  eventType: string;
  roomName?: string | null;
}): Promise<"claimed" | "duplicate" | "reclaimed" | "skipped"> {
  const supabase = createServiceRoleSupabase();
  if (!supabase) return "skipped";

  const { error } = await supabase.from("daily_webhook_events").insert({
    event_id: input.eventId,
    event_type: input.eventType,
    room_name: input.roomName ?? null,
    status: "processed",
    received_at: new Date().toISOString(),
  });

  if (!error) return "claimed";

  if (error.code === "23505") {
    const { data: existing } = await supabase
      .from("daily_webhook_events")
      .select("status")
      .eq("event_id", input.eventId)
      .maybeSingle();
    if (existing?.status === "error") {
      await supabase
        .from("daily_webhook_events")
        .update({
          status: "processed",
          error_message: null,
          room_name: input.roomName ?? null,
          received_at: new Date().toISOString(),
        })
        .eq("event_id", input.eventId)
        .eq("status", "error");
      return "reclaimed";
    }
    return "duplicate";
  }

  logDaily("webhook_claim_failed", {
    eventId: input.eventId,
    message: error.message,
  });
  return "skipped";
}

async function finalizeWebhookEvent(input: {
  eventId: string;
  sessionId?: string | null;
  status: "processed" | "ignored" | "error";
  errorMessage?: string;
}): Promise<void> {
  const supabase = createServiceRoleSupabase();
  if (!supabase) return;
  await supabase
    .from("daily_webhook_events")
    .update({
      session_id: input.sessionId ?? null,
      status: input.status,
      error_message: input.errorMessage ?? null,
      processed_at: new Date().toISOString(),
    })
    .eq("event_id", input.eventId);
}

async function processTranscriptWebhook(input: {
  eventType: string;
  eventId: string | null;
  payload: Record<string, unknown> | undefined;
}): Promise<ProcessDailyWebhookResult> {
  const transcript = parseTranscriptPayload(input.payload);
  if (!transcript) {
    logDaily("webhook_bad_transcript_payload", {
      eventType: input.eventType,
      eventId: input.eventId,
    });
    return { ok: true, status: "ignored", eventType: input.eventType };
  }

  if (isPrivateTrialDailyRoom(transcript.roomName)) return { ok:true,status:"ignored",eventType:input.eventType };
  if (input.eventId) {
    const claim = await claimWebhookEvent({
      eventId: input.eventId,
      eventType: input.eventType,
      roomName: transcript.roomName,
    });
    if (claim === "duplicate") {
      return { ok: true, status: "duplicate", eventType: input.eventType };
    }
  }

  const sessionId = await findSessionIdByDailyRoomName(transcript.roomName);
  if (!sessionId) {
    if (input.eventId) {
      await finalizeWebhookEvent({
        eventId: input.eventId,
        status: "ignored",
        errorMessage: "No class_sessions row for transcript room",
      });
    }
    return { ok: true, status: "ignored", eventType: input.eventType, sessionId: null };
  }

  try {
    if (input.eventType === "transcript.started") {
      await createProcessingTranscriptRow({
        sessionId,
        roomName: transcript.roomName,
      });
    } else if (input.eventType === "transcript.ready-to-download") {
      await persistReadyTranscript({
        sessionId,
        dailyTranscriptId: transcript.transcriptId,
        roomName: transcript.roomName,
        durationSeconds: transcript.duration ?? null,
      });
      const { tryAutoGenerateSpeakingReport } = await import(
        "@/lib/speaking-reports/store"
      );
      await tryAutoGenerateSpeakingReport(sessionId);
    } else if (input.eventType === "transcript.error") {
      await markLatestProcessingFailed(
        sessionId,
        transcript.error ?? "Daily transcript error",
      );
    }

    if (input.eventId) {
      await finalizeWebhookEvent({
        eventId: input.eventId,
        sessionId,
        status: "processed",
      });
    }
    return { ok: true, status: "processed", eventType: input.eventType, sessionId };
  } catch (error) {
    const message = error instanceof Error ? error.message : "transcript process failed";
    logDaily("webhook_transcript_error", {
      eventType: input.eventType,
      eventId: input.eventId,
      message,
    });
    if (input.eventId) {
      await finalizeWebhookEvent({
        eventId: input.eventId,
        sessionId,
        status: "error",
        errorMessage: message,
      });
    }
    return { ok: true, status: "ignored", eventType: input.eventType, sessionId };
  }
}

async function processRecordingWebhook(input: {
  eventType: string;
  eventId: string | null;
  payload: Record<string, unknown> | undefined;
}): Promise<ProcessDailyWebhookResult> {
  const recording = parseRecordingPayload(input.payload);
  if (!recording) {
    logDaily("webhook_bad_recording_payload", {
      eventType: input.eventType,
      eventId: input.eventId,
    });
    return { ok: true, status: "ignored", eventType: input.eventType };
  }

  if (isPrivateTrialDailyRoom(recording.roomName)) return { ok:true,status:"ignored",eventType:input.eventType };
  if (input.eventId) {
    const claim = await claimWebhookEvent({
      eventId: input.eventId,
      eventType: input.eventType,
      roomName: recording.roomName,
    });
    if (claim === "duplicate") {
      return { ok: true, status: "duplicate", eventType: input.eventType };
    }
  }

  const sessionId = await findSessionIdByDailyRoomName(recording.roomName);
  if (!sessionId) {
    if (input.eventId) {
      await finalizeWebhookEvent({
        eventId: input.eventId,
        status: "ignored",
        errorMessage: "No class_sessions row for recording room",
      });
    }
    return { ok: true, status: "ignored", eventType: input.eventType, sessionId: null };
  }

  try {
    if (input.eventType === "recording.started") {
      await createProcessingRecordingRow({
        sessionId,
        roomName: recording.roomName,
      });
    } else if (input.eventType === "recording.ready-to-download") {
      await persistReadyRecording({
        sessionId,
        dailyRecordingId: recording.recordingId,
        roomName: recording.roomName,
        durationSeconds: recording.duration ?? null,
      });
    } else if (input.eventType === "recording.error") {
      await markLatestRecordingFailed(
        sessionId,
        recording.error ?? "Daily recording error",
      );
    }

    if (input.eventId) {
      await finalizeWebhookEvent({
        eventId: input.eventId,
        sessionId,
        status: "processed",
      });
    }
    return { ok: true, status: "processed", eventType: input.eventType, sessionId };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "recording process failed";
    logDaily("webhook_recording_error", {
      eventType: input.eventType,
      eventId: input.eventId,
      message,
    });
    if (input.eventId) {
      await finalizeWebhookEvent({
        eventId: input.eventId,
        sessionId,
        status: "error",
        errorMessage: message,
      });
    }
    return { ok: true, status: "ignored", eventType: input.eventType, sessionId };
  }
}

/**
 * Handle a verified Daily webhook body (signature already checked).
 */
export async function processDailyWebhookBody(
  rawJson: unknown,
): Promise<ProcessDailyWebhookResult> {
  const envelope = parseDailyWebhookEnvelope(rawJson);
  if (!envelope?.type) {
    return { ok: true, status: "ignored" };
  }

  const eventType = envelope.type;
  const reportedRoom=envelope.payload?.room ?? envelope.payload?.room_name;
  if(isPrivateTrialDailyRoom(reportedRoom) && !["participant.joined","participant.left"].includes(eventType))
    return {ok:true,status:"ignored",eventType};
  const eventId =
    typeof envelope.id === "string" && envelope.id.trim()
      ? envelope.id.trim()
      : null;

  if (DAILY_TRANSCRIPT_WEBHOOK_TYPES.has(eventType)) {
    return processTranscriptWebhook({
      eventType,
      eventId,
      payload: envelope.payload,
    });
  }

  if (DAILY_RECORDING_WEBHOOK_TYPES.has(eventType)) {
    return processRecordingWebhook({
      eventType,
      eventId,
      payload: envelope.payload,
    });
  }

  if (eventType !== "participant.joined" && eventType !== "participant.left") {
    if (eventId) {
      await claimWebhookEvent({
        eventId,
        eventType,
        roomName: null,
      });
      await finalizeWebhookEvent({
        eventId,
        status: "ignored",
      });
    }
    return { ok: true, status: "ignored", eventType };
  }

  const participant = parseParticipantPayload(envelope.payload);
  if (!participant) {
    logDaily("webhook_bad_payload", { eventType, eventId });
    return { ok: true, status: "ignored", eventType };
  }

  if (isPrivateTrialDailyRoom(participant.room)) {
    const environment=trustedTrialEnvironment();
    if (!environment || !participant.room.startsWith(`wke-trial-${environment}-`) || eventType!=="participant.joined")
      return {ok:true,status:"ignored",eventType};
    const {getTrial,trialDb,trialEnabled,trialEvent,trialMediaRoomName}=await import("@/lib/trial-classroom/server");
    if(!trialEnabled())return {ok:true,status:"ignored",eventType};
    const {data:session,error}=await trialDb().from("class_sessions").select("id")
      .eq("daily_room_name",participant.room).eq("trial_native",true).eq("trial_environment",environment).maybeSingle();
    if(error)throw new Error("Trial webhook unavailable");
    const trial=session?.id?await getTrial(session.id):null;
    if(!trial || trial.state!=="live" || Date.parse(trial.expires_at)<=Date.now() || participant.room!==trialMediaRoomName(trial.session_id,trial.generation))
      return {ok:true,status:"ignored",eventType};
    const {data:lease,error:leaseError}=await trialDb().from("native_trial_leases").select("id")
      .eq("id",participant.user_id).eq("session_id",trial.session_id).eq("environment",environment).eq("generation",trial.generation).is("revoked_at",null).maybeSingle();
    if(leaseError)throw new Error("Trial webhook unavailable");
    if(lease)await trialEvent(trial,lease.id,"media_join");
    return {ok:true,status:"processed",eventType,sessionId:trial.session_id};
  }
  if (eventId) {
    const claim = await claimWebhookEvent({
      eventId,
      eventType,
      roomName: participant.room,
    });
    if (claim === "duplicate") {
      return { ok: true, status: "duplicate", eventType };
    }
  }

  const sessionId = await findSessionIdByDailyRoomName(participant.room);
  if (!sessionId) {
    logDaily("webhook_unknown_room", {
      eventType,
      roomName: participant.room,
    });
    if (eventId) {
      await finalizeWebhookEvent({
        eventId,
        status: "ignored",
        errorMessage: "No class_sessions row for daily_room_name",
      });
    }
    return { ok: true, status: "ignored", eventType, sessionId: null };
  }

  const role = dailyRoleFromWebhook({
    owner: Boolean(participant.owner),
    userId: participant.user_id,
  });

  try {
    if (eventType === "participant.joined") {
      await recordVerifiedAttendanceJoin({
        sessionId,
        participantKey: participant.user_id,
        role,
        dailyParticipantId: participant.session_id,
        joinedAtUnix: participant.joined_at,
      });
    } else {
      await recordVerifiedAttendanceLeave({
        sessionId,
        participantKey: participant.user_id,
        role,
        dailyParticipantId: participant.session_id,
        joinedAtUnix: participant.joined_at,
        durationSeconds: participant.duration,
      });
    }

    if (eventId) {
      await finalizeWebhookEvent({
        eventId,
        sessionId,
        status: "processed",
      });
    }

    return { ok: true, status: "processed", eventType, sessionId };
  } catch (error) {
    const message = error instanceof Error ? error.message : "process failed";
    logDaily("webhook_process_error", {
      eventType,
      eventId,
      message,
    });
    if (eventId) {
      await finalizeWebhookEvent({
        eventId,
        sessionId,
        status: "error",
        errorMessage: message,
      });
    }
    return { ok: true, status: "ignored", eventType, sessionId };
  }
}
