import { createClient } from '@/lib/supabase/server';
import { unstable_noStore as noStore } from "next/cache";
import { getClassLiveState } from "@/lib/class-schedule/live-state";
import { getStudentClassMembership, getStudentClassMemberships } from "@/lib/data/student-classes";
import {
  studentLandingPath,
  type StudentClassLiveSession,
} from "@/lib/student-live/types";

function mapFromLiveState(
  membership: { classId: string; title: string },
  state: Awaited<ReturnType<typeof getClassLiveState>>,
): StudentClassLiveSession | null {
  if (!state.sessionId || !state.joinCode) return null;
  if (state.phase !== "waiting" && state.phase !== "live") return null;
  if (!state.canStudentEnterWaiting && !state.canStudentEnterLive) return null;

  return {
    classId: membership.classId,
    classTitle: membership.title,
    sessionId: state.sessionId,
    joinCode: state.joinCode,
    sessionTitle: state.sessionTitle ?? "Virtual Classroom",
    phase: state.phase,
    kind: state.kind,
    classPhase: state.classPhase,
    occurrenceLabel: state.occurrenceLabel,
    meetingSlotId: state.meetingSlotId,
    canEnterWaiting: state.canStudentEnterWaiting,
    canEnterLive: state.canStudentEnterLive,
    landingPath: studentLandingPath(state.sessionId, state.phase),
  };
}

type BetaClassRow = { class_id: string; session_id: string; session_title: string };

async function listBetaClasses(): Promise<BetaClassRow[]> {
  const db = await createClient();
  const { data, error } = await db.rpc('beta_live_student_classes');
  return !error && Array.isArray(data) ? data : [];
}

function mapBetaClass(membership: { classId: string; title: string }, beta: BetaClassRow[]): StudentClassLiveSession | null {
  const room = beta.find((row) => row.class_id === membership.classId);
  return room ? {
    runtime: 'beta',
    classId: membership.classId,
    classTitle: membership.title,
    sessionId: room.session_id,
    sessionTitle: room.session_title,
    joinCode: '',
    phase: 'live',
    kind: null,
    classPhase: null,
    occurrenceLabel: null,
    meetingSlotId: null,
    canEnterWaiting: false,
    canEnterLive: true,
    landingPath: '/beta-live/' + encodeURIComponent(room.session_id),
  } : null;
}

/** Waiting or live VC for one enrolled class (null if idle / none). */
export async function getActiveLiveSessionForStudentClass(
  classId: string,
): Promise<StudentClassLiveSession | null> {
  noStore();
  const membership = await getStudentClassMembership(classId);
  if (!membership) return null;

  const state = await getClassLiveState(classId);
  return mapFromLiveState(membership, state) ?? mapBetaClass(membership, await listBetaClasses());
}

/** All waiting/live VC sessions for the signed-in student's enrolled classes. */
export async function listActiveLiveSessionsForStudent(): Promise<StudentClassLiveSession[]> {
  noStore();
  const memberships = await getStudentClassMemberships();
  const live: StudentClassLiveSession[] = [];
  if (memberships.length === 0) return live;
  let beta: BetaClassRow[] | undefined;

  for (const membership of memberships) {
    const state = await getClassLiveState(membership.classId);
    const current = mapFromLiveState(membership, state);
    if (!current) beta ??= await listBetaClasses();
    const mapped = current ?? mapBetaClass(membership, beta ?? []);
    if (mapped) live.push(mapped);
  }

  return live;
}
