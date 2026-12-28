import "server-only";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { isTeacher } from "@/lib/auth/roles";
import { listMeetingSlotsForTeacherClasses } from "@/lib/data/class-meeting-slots";
import { buildDeskMeetings, type DeskTrialOccurrence } from "@/lib/teacher/desk-schedule";

/** RLS-protected, owner-filtered calendar summary. Never uses service-role data. */
export async function loadDeskMeetings(classIds: string[], now = new Date()) {
  const { user, supabase } = await getRequestAuth();
  if (!user?.id || !isTeacher(user)) throw new Error("Teacher authentication required.");
  if (!classIds.length) return [];
  const until = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const [slots, trials] = await Promise.all([
    listMeetingSlotsForTeacherClasses(classIds),
    supabase.from("trial_occurrences").select("id,class_id,starts_at,timezone").eq("teacher_id", user.id)
      .in("class_id", classIds).gte("starts_at", now.toISOString()).lte("starts_at", until),
  ]);
  if (trials.error) throw trials.error;
  return buildDeskMeetings(slots, (trials.data ?? []) as DeskTrialOccurrence[], classIds, now);
}
