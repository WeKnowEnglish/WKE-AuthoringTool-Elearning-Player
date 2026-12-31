import { trustedTrialEnvironment } from "@/lib/trial-classroom/environment";
import { isPrivateTrialSessionId, isPrivateTrialSessionRow } from "@/lib/trial-classroom/legacy-guard";
import "server-only";

import type {
  ClassSessionKind,
  ClassSessionPhase,
} from "@/lib/class-schedule/class-clock";
import {
  endedSessionDismissesOccurrence,
  occurrenceDismissWindowBounds,
} from "@/lib/class-schedule/dismissed-occurrence";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import type {
  VirtualClassroomSessionRecord,
  VirtualClassroomSessionStatus,
} from "@/lib/virtual-classroom/domain";

function mapRow(row: Record<string, unknown>): VirtualClassroomSessionRecord {
  const status = row.status as VirtualClassroomSessionStatus;
  const kind = (row.session_kind as ClassSessionKind | null) ?? "extra";
  const phase =
    (row.class_phase as ClassSessionPhase | null) ??
    (status === "ended" ? "ended" : "live");
  return {
    id: row.id as string,
    classId: (row.class_id as string | null) ?? null,
    trialNative: row.trial_native === true,
    standaloneNativeRealtime: row.standalone_native_realtime === true,
    classLinkedNativeRealtime: row.class_linked_native_realtime === true,
    classLessonId: (row.class_lesson_id as string | null) ?? null,
    lessonReleaseId: (row.lesson_release_id as string | null) ?? null,
    joinCode: (row.join_code as string) ?? "",
    liveblocksRoomId: (row.liveblocks_room_id as string) ?? "",
    title: row.title as string,
    status,
    createdBy: row.created_by as string,
    createdAt: row.created_at as string,
    endedAt: (row.ended_at as string | null) ?? null,
    meetingSlotId: (row.meeting_slot_id as string | null) ?? null,
    occurrenceStartsAt: (row.occurrence_starts_at as string | null) ?? null,
    occurrenceEndsAt: (row.occurrence_ends_at as string | null) ?? null,
    sessionKind: kind === "scheduled" ? "scheduled" : "extra",
    classPhase: phase,
  };
}

function requireServiceRoleClient() {
  const supabase = createServiceRoleSupabase();
  if (!supabase) {
    throw new Error(
      "Virtual Classroom persistence is unavailable. Configure SUPABASE_SERVICE_ROLE_KEY.",
    );
  }
  return supabase;
}

export async function endActiveSessionsForClass(classId: string): Promise<void> {
  const supabase = requireServiceRoleClient();
  const { error } = await supabase
    .from("class_sessions")
    .update({
      status: "ended",
      ended_at: new Date().toISOString(),
      class_phase: "ended",
    })
    .eq("class_id", classId)
    .eq("class_linked_native_realtime", true)
    .eq("status", "active");
  if (error) throw error;
}

/** Ends other active one-off sessions created by this teacher. */
export async function endActiveOneOffSessionsForTeacher(teacherId: string): Promise<void> {
  const supabase = requireServiceRoleClient();
  const { error } = await supabase
    .from("class_sessions")
    .update({
      status: "ended",
      ended_at: new Date().toISOString(),
      class_phase: "ended",
    })
    .eq("created_by", teacherId)
    .is("class_id", null)
    .eq("standalone_native_realtime", true)
    .eq("status", "active");
  if (error) throw error;
}

export type CreateVirtualClassroomSessionInput = {
  id: string;
  classId: string | null;
  standaloneNativeRealtime?: boolean;
  classLinkedNativeRealtime?: boolean;
  classLessonId?: string | null;
  joinCode: string;
  liveblocksRoomId: string;
  title: string;
  createdBy: string;
  meetingSlotId?: string | null;
  occurrenceStartsAt?: string | null;
  occurrenceEndsAt?: string | null;
  sessionKind?: ClassSessionKind;
  classPhase?: ClassSessionPhase;
};

export async function createVirtualClassroomSession(
  input: CreateVirtualClassroomSessionInput,
): Promise<void> {
  if (isPrivateTrialSessionId(input.id)) throw new Error("Reserved private trial session.");
  if (input.classId ? input.classLinkedNativeRealtime !== true || input.standaloneNativeRealtime === true : input.standaloneNativeRealtime !== true || input.classLinkedNativeRealtime === true) throw new Error("Only new native classroom sessions may be created.");
  const supabase = requireServiceRoleClient();

  if (input.classId) {
    await endActiveSessionsForClass(input.classId);
  } else {
    await endActiveOneOffSessionsForTeacher(input.createdBy);
  }

  // New room IDs must never overwrite a previous room or its fixed provider.
  const { error } = await supabase.from("class_sessions").insert({
    id: input.id,
    class_id: input.classId,
    ...(input.standaloneNativeRealtime === true ? { standalone_native_realtime: true } : {}),
    ...(input.classLinkedNativeRealtime === true ? { class_linked_native_realtime: true } : {}),
    class_lesson_id: input.classLessonId ?? null,
    join_code: input.joinCode,
    liveblocks_room_id: input.liveblocksRoomId,
    title: input.title,
    status: "active",
    created_by: input.createdBy,
    ended_at: null,
    meeting_slot_id: input.meetingSlotId ?? null,
    occurrence_starts_at: input.occurrenceStartsAt ?? null,
    occurrence_ends_at: input.occurrenceEndsAt ?? null,
    session_kind: input.sessionKind ?? "extra",
    class_phase: input.classPhase ?? "live",
  });
  if (error) throw error;
}

export async function updateVirtualClassroomSessionPhase(
  sessionId: string,
  classPhase: ClassSessionPhase,
): Promise<VirtualClassroomSessionRecord | null> {
  if(isPrivateTrialSessionId(sessionId))return null;
  const supabase = requireServiceRoleClient();
  const patch: Record<string, unknown> = {
    class_phase: classPhase,
  };
  if (classPhase === "ended") {
    patch.status = "ended";
    patch.ended_at = new Date().toISOString();
  }
  const { data, error } = await supabase
    .from("class_sessions")
    .update(patch)
    .eq("id", sessionId)
    .select("*")
    .maybeSingle();
  if (error) throw error;
  if (!data || isPrivateTrialSessionRow(data as Record<string, unknown>)) return null;
  return mapRow(data as Record<string, unknown>);
}

export async function setVirtualClassroomSessionLesson(input: {
  sessionId: string;
  classLessonId: string | null;
}): Promise<VirtualClassroomSessionRecord | null> {
  if(isPrivateTrialSessionId(input.sessionId))return null;
  const supabase = createServiceRoleSupabase();
  if (!supabase) return null;
  const { data } = await supabase
    .from("class_sessions")
    .update({ class_lesson_id: input.classLessonId })
    .eq("id", input.sessionId)
    .eq("status", "active")
    .select("*")
    .maybeSingle();
  if (!data || isPrivateTrialSessionRow(data as Record<string, unknown>)) return null;
  return mapRow(data as Record<string, unknown>);
}

export async function getVirtualClassroomSessionByJoinCode(
  joinCode: string,
): Promise<VirtualClassroomSessionRecord | null> {
  const supabase = createServiceRoleSupabase();
  if (!supabase) return null;
  const { data } = await supabase
    .from("class_sessions")
    .select("*")
    .eq("join_code", joinCode.toUpperCase())
    .maybeSingle();
  if (!data || data.trial_native===true || isPrivateTrialSessionId(data.id)) return null;
  return mapRow(data as Record<string, unknown>);
}

export async function getVirtualClassroomSessionById(
  sessionId: string,
): Promise<VirtualClassroomSessionRecord | null> {
  if (isPrivateTrialSessionId(sessionId) && (!sessionId.startsWith("vcs_trial_") || process.env.NATIVE_TRIAL_ENABLED !== "true" || !trustedTrialEnvironment())) return null;
  const supabase = createServiceRoleSupabase();
  if (!supabase) return null;
  const { data } = await supabase
    .from("class_sessions")
    .select("*")
    .eq("id", sessionId)
    .maybeSingle();
  if (!data || ((data.trial_native===true || isPrivateTrialSessionId(data.id)) && (!trustedTrialEnvironment() || data.trial_environment!==trustedTrialEnvironment() || process.env.NATIVE_TRIAL_ENABLED!=="true"))) return null;
  return mapRow(data as Record<string, unknown>);
}

export async function getActiveVirtualClassroomForClass(
  classId: string,
): Promise<VirtualClassroomSessionRecord | null> {
  const supabase = createServiceRoleSupabase();
  if (!supabase) return null;
  const { data } = await supabase
    .from("class_sessions")
    .select("*")
    .eq("class_id", classId)
    .eq("status", "active")
    .or("class_linked_native_realtime.eq.true,and(join_code.is.null,liveblocks_room_id.is.null)")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data || isPrivateTrialSessionRow(data as Record<string, unknown>)) return null;
  return mapRow(data as Record<string, unknown>);
}

/**
 * Teacher ended a session for this occurrence — block auto clock from reopening.
 * Covers scheduled (bound/unbound), extra, and early-ended sessions.
 */
export async function hasTeacherDismissedOccurrence(input: {
  classId: string;
  meetingSlotId: string;
  occurrenceStartsAt: string | Date;
  occurrenceEndsAt: string | Date;
}): Promise<boolean> {
  const supabase = createServiceRoleSupabase();
  if (!supabase) return false;

  const bounds = occurrenceDismissWindowBounds(input);
  if (!bounds) return false;

  const queryStart = new Date(
    bounds.windowStartMs - 24 * 60 * 60 * 1000,
  ).toISOString();

  const { data, error } = await supabase
    .from("class_sessions")
    .select(
      "occurrence_starts_at, meeting_slot_id, session_kind, ended_at, created_at",
    )
    .eq("class_id", input.classId)
    .eq("status", "ended")
    .gte("ended_at", queryStart)
    .order("ended_at", { ascending: false })
    .limit(25);

  if (error) throw error;

  return (data ?? []).some((row) =>
    endedSessionDismissesOccurrence(
      {
        occurrence_starts_at: row.occurrence_starts_at as string | null,
        meeting_slot_id: row.meeting_slot_id as string | null,
        session_kind: row.session_kind as string | null,
        ended_at: row.ended_at as string | null,
        created_at: row.created_at as string | null,
      },
      input,
    ),
  );
}

/** @deprecated Prefer hasTeacherDismissedOccurrence (requires occurrenceEndsAt). */
export async function hasEndedSessionForOccurrence(input: {
  classId: string;
  meetingSlotId: string;
  occurrenceStartsAt: string | Date;
  occurrenceEndsAt?: string | Date;
}): Promise<boolean> {
  const occurrenceEndsAt =
    input.occurrenceEndsAt ??
    (typeof input.occurrenceStartsAt === "string"
      ? new Date(
          new Date(input.occurrenceStartsAt).getTime() + 60 * 60 * 1000,
        ).toISOString()
      : new Date(input.occurrenceStartsAt.getTime() + 60 * 60 * 1000));

  return hasTeacherDismissedOccurrence({
    classId: input.classId,
    meetingSlotId: input.meetingSlotId,
    occurrenceStartsAt: input.occurrenceStartsAt,
    occurrenceEndsAt,
  });
}

export async function endVirtualClassroomSession(
  sessionId: string,
): Promise<VirtualClassroomSessionRecord | null> {
  if(isPrivateTrialSessionId(sessionId))return null;
  const supabase = createServiceRoleSupabase();
  if (!supabase) return null;
  const endedAt = new Date().toISOString();
  const { data } = await supabase
    .from("class_sessions")
    .update({
      status: "ended",
      ended_at: endedAt,
      class_phase: "ended",
    })
    .eq("id", sessionId)
    .select("*")
    .maybeSingle();
  if (!data || isPrivateTrialSessionRow(data as Record<string, unknown>)) return null;
  return mapRow(data as Record<string, unknown>);
}

export async function listWhiteboardRoomsForClassSession(
  classSessionId: string,
): Promise<string[]> {
  const supabase = createServiceRoleSupabase();
  if (!supabase) return [];
  const { data } = await supabase
    .from("whiteboard_rounds")
    .select("liveblocks_room_id")
    .eq("session_id", classSessionId);
  return (data ?? [])
    .map((row) => row.liveblocks_room_id as string)
    .filter(Boolean);
}
