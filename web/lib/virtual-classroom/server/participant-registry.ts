import { requireTrialEnvironment } from "@/lib/trial-classroom/environment";
import "server-only";

import {
  listSessionAttendanceRecords,
  type SessionAttendanceRecord,
} from "@/lib/daily/attendance";

const ACTIVE_LOBBY_MAX_AGE_MS = 90_000;

export function activeClassroomStudentIds(records: SessionAttendanceRecord[]): string[] {
  const now = Date.now();
  return [...new Set(
    records
      .filter(
        (record) =>
          record.role === "student" &&
          Boolean(record.userId) &&
          ((Boolean(record.lobbyFirstJoinedAt) &&
            !record.lobbyLastLeftAt &&
            Boolean(record.lobbyLastSeenAt) &&
            now - new Date(record.lobbyLastSeenAt as string).getTime() < ACTIVE_LOBBY_MAX_AGE_MS) ||
            (record.videoJoinCount > 0 && !record.videoLastLeftAt)),
      )
      .map((record) => record.userId as string),
  )];
}

/** Server-readable roster for teacher tools; Presence itself remains browser-only. */
export async function listActiveClassroomStudentIds(sessionId: string): Promise<string[]> {
  if (sessionId.startsWith("vcs_trial_")) {
    const { getTrial, trialDb } = await import("@/lib/trial-classroom/server");
    const trial = await getTrial(sessionId);
    if (!trial || trial.state !== "live" || Date.parse(trial.expires_at)<=Date.now()) return [];
    const { data,error } = await trialDb().from("native_trial_leases").select("id").eq("session_id",sessionId).eq("environment",requireTrialEnvironment()).eq("generation",trial.generation).is("revoked_at",null).gt("last_seen_at",new Date(Date.now()-90000).toISOString());
    if (error) throw new Error("Trial roster unavailable");
    return (data ?? []).map(row=>row.id as string);
  }
  return activeClassroomStudentIds(await listSessionAttendanceRecords(sessionId));
}
