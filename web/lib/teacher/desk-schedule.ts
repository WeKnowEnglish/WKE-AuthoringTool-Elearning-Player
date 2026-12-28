import type { ClassMeetingSlot } from "@/lib/class-schedule/types";
import { resolveNextClassMeeting } from "@/lib/class-schedule/next-meeting";

export type DeskMeeting = { id: string; classId: string; startsAt: string; timezone: string; kind: "weekly" | "trial" };
export type DeskTrialOccurrence = { id: string; class_id: string; starts_at: string; timezone: string };

/** Recur each existing weekly slot once in the next seven days; never invent a meeting. */
export function buildDeskMeetings(slots: ClassMeetingSlot[], trials: DeskTrialOccurrence[], ownedIds: string[], now: Date): DeskMeeting[] {
  const owned = new Set(ownedIds);
  const from = now.getTime();
  const until = from + 7 * 24 * 60 * 60 * 1000;
  const meetings: DeskMeeting[] = [];
  for (const slot of slots) {
    if (!owned.has(slot.classId)) continue;
    const next = resolveNextClassMeeting([slot], now);
    if (!next) throw new Error("Could not resolve an existing weekly class time.");
    meetings.push({ id: slot.id, classId: slot.classId, startsAt: next.startsAt, timezone: slot.timezone, kind: "weekly" });
  }
  for (const trial of trials) {
    if (!owned.has(trial.class_id)) continue;
    meetings.push({ id: trial.id, classId: trial.class_id, startsAt: trial.starts_at, timezone: trial.timezone, kind: "trial" });
  }
  return meetings.filter(meeting => {
    const ts = Date.parse(meeting.startsAt);
    return Number.isFinite(ts) && ts > from && ts <= until;
  }).sort((a,b) => Date.parse(a.startsAt)-Date.parse(b.startsAt));
}

export function deskMeetingLabel(meeting: DeskMeeting): string {
  const at = new Date(meeting.startsAt);
  const options: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" };
  try { return new Intl.DateTimeFormat("en-US", { ...options, timeZone: meeting.timezone }).format(at); }
  catch { return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(at); }
}

export function chooseDeskClass(activeIds: string[], meetings: DeskMeeting[], requested?: string): string | null {
  if (requested && activeIds.includes(requested)) return requested;
  return meetings.find(meeting => activeIds.includes(meeting.classId))?.classId ?? activeIds[0] ?? null;
}


/** One visual calendar tile and local class time, derived from the same real meeting as the list. */
export function deskMeetingVisual(meeting: DeskMeeting): { day: string; month: string; weekday: string; time: string } {
  const at = new Date(meeting.startsAt);
  const format = (options: Intl.DateTimeFormatOptions) => {
    try { return new Intl.DateTimeFormat("en-US", { ...options, timeZone: meeting.timezone }).format(at); }
    catch { return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(at); }
  };
  return { day: format({ day: "numeric" }), month: format({ month: "short" }), weekday: format({ weekday: "short" }), time: format({ hour: "numeric", minute: "2-digit", timeZoneName: "short" }) };
}
