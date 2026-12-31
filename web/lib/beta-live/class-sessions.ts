import { isPrivateTrialSessionId } from "@/lib/trial-classroom/legacy-guard";
import "server-only";

import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import type { BetaLiveSession } from "./types";

const betaSessionIdPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

function classError(message: string, code = "42501") {
  return Object.assign(new Error(message), { code });
}

function serviceClient() {
  const db = createServiceRoleSupabase();
  if (!db) throw new Error("Classroom persistence is unavailable.");
  return db;
}

export async function getBetaClassBinding(sessionId: string) {
  if (isPrivateTrialSessionId(sessionId)) return null;
  const db = serviceClient();
  const { data, error } = await db.from("class_sessions")
    .select("id,class_id,created_by,status,title")
    .eq("id", sessionId).maybeSingle();
  if (error) throw error;
  return data as { id: string; class_id: string; created_by: string; status: string; title: string } | null;
}

export async function requireBetaClassOwner(classId: string, userId: string) {
  const db = serviceClient();
  const { data: classroom, error } = await db.from("teacher_classes")
    .select("id,teacher_id,title,archived_at").eq("id", classId).maybeSingle();
  if (error) throw error;
  if (!classroom || classroom.teacher_id !== userId || classroom.archived_at) {
    throw classError("Choose one of your active classes.");
  }
  return classroom;
}

/** The class directory uses the same session records as the existing class hub. */
export async function linkBetaClassSession(session: BetaLiveSession, classId: string, userId: string) {
  if (isPrivateTrialSessionId(session.id) || session.teacher_id !== userId) throw classError("Classroom host required.");
  const classroom = await requireBetaClassOwner(classId, userId);
  const db = serviceClient();
  const existing = await getBetaClassBinding(session.id);
  if (existing) {
    if (existing.class_id !== classId || existing.created_by !== userId) {
      throw classError("End your current video lesson before switching classes.", "P0001");
    }
    if (existing.status !== "active") throw classError("This class video lesson has ended.", "P0001");
    return existing;
  }
  const { data: active, error: activeError } = await db.from("class_sessions")
    .select("id,join_code").eq("class_id", classId).eq("status", "active");
  if (activeError) throw activeError;
  if (active?.some((row) => row.join_code)) {
    throw classError("End the active classroom before starting another video lesson.", "P0001");
  }
  const ids = (active ?? []).filter((row) => betaSessionIdPattern.test(row.id)).map((row) => row.id);
  if (ids.length) {
    const { data: rooms, error: roomError } = await db.from("beta_live_sessions")
      .select("id,status,expires_at").in("id", ids);
    if (roomError) throw roomError;
    if (rooms?.some((room) => room.status === "active" && Date.parse(room.expires_at) > Date.now())) {
      throw classError("End the active classroom before starting another video lesson.", "P0001");
    }
    const stale = rooms?.map((room) => room.id) ?? [];
    if (stale.length) {
      const { error: cleanupError } = await db.from("class_sessions")
        .update({ status: "ended", class_phase: "ended", ended_at: new Date().toISOString() })
        .in("id", stale).eq("class_id", classId).eq("created_by", userId).eq("status", "active");
      if (cleanupError) throw cleanupError;
    }
  }

  const record = {
    id: session.id, class_id: classId, created_by: userId, title: classroom.title,
    status: "active", session_kind: "extra", class_phase: "live",
    join_code: null, liveblocks_room_id: null,
  };
  const { error: insertError } = await db.from("class_sessions").insert(record);
  if (insertError) {
    if (insertError.code !== "23505") throw insertError;
    const current = await getBetaClassBinding(session.id);
    if (!current || current.class_id !== classId || current.created_by !== userId || current.status !== "active") {
      throw classError("End your current video lesson before switching classes.", "P0001");
    }
    return current;
  }
  return record;
}

/**
 * Website entry uses the enrolled class's existing invitation contract.
 * Explicit invitation links keep their existing Beta authentication and seat gate.
 */
export async function getBetaClassInvitation(sessionId: string, studentId: string) {
  const binding = await getBetaClassBinding(sessionId);
  if (!binding) return null;
  if (binding.status !== "active") throw classError("This class video lesson has ended.", "P0001");
  const db = serviceClient();
  const { data: classroom, error: classFailure } = await db.from("teacher_classes")
    .select("teacher_id,archived_at").eq("id", binding.class_id).maybeSingle();
  if (classFailure) throw classFailure;
  if (!classroom || classroom.archived_at || classroom.teacher_id !== binding.created_by) {
    throw classError("Classroom unavailable.");
  }
  if (studentId !== classroom.teacher_id) {
    const { data: enrollment, error } = await db.from("class_enrollments")
      .select("student_id").eq("class_id", binding.class_id).eq("student_id", studentId).maybeSingle();
    if (error) throw error;
    if (!enrollment) throw classError("Join with an account enrolled in this class.");
  }
  const { data: session, error } = await db.from("beta_live_sessions")
    .select("invitation,teacher_id").eq("id", sessionId).maybeSingle();
  if (error) throw error;
  if (!session || session.teacher_id !== classroom.teacher_id) throw classError("Classroom unavailable.");
  return session.invitation as string;
}

export async function endBetaClassSession(sessionId: string, userId: string) {
  if (isPrivateTrialSessionId(sessionId)) return;
  const { error } = await serviceClient().from("class_sessions")
    .update({ status: "ended", class_phase: "ended", ended_at: new Date().toISOString() })
    .eq("id", sessionId).eq("created_by", userId).eq("status", "active");
  if (error) throw error;
}

/** Class IDs come from the authenticated student's membership lookup. */
export async function listBetaClasses(classIds: string[]) {
  if (classIds.length === 0) return [];
  const db = createServiceRoleSupabase();
  if (!db) return [];
  const { data: bindings, error } = await db.from("class_sessions")
    .select("id,class_id,title,created_by").in("class_id", classIds)
    .eq("status", "active").is("join_code", null).is("liveblocks_room_id", null);
  if (error) throw error;
  const candidates = (bindings ?? []).filter((row) => betaSessionIdPattern.test(row.id));
  if (candidates.length === 0) return [];
  const { data: sessions, error: sessionError } = await db.from("beta_live_sessions")
    .select("id,teacher_id").in("id", candidates.map((row) => row.id))
    .eq("status", "active").gt("expires_at", new Date().toISOString());
  if (sessionError) throw sessionError;
  return candidates.filter((binding) =>
    sessions?.some((session) => session.id === binding.id && session.teacher_id === binding.created_by))
    .map((binding) => ({ class_id: binding.class_id as string, session_id: binding.id as string, session_title: binding.title as string }));
}
