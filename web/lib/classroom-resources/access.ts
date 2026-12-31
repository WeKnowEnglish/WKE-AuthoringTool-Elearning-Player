import 'server-only';
import { isPrivateTrialSessionId } from '@/lib/trial-classroom/legacy-guard';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { isTeacher } from '@/lib/auth/roles';
import { getVirtualClassroomSessionById } from '@/lib/virtual-classroom/server/session';
import { authorizeVirtualClassroomRuntimeReader } from '@/lib/virtual-classroom/server/runtime-access';
import { VC_HOST_COOKIE, VC_MEMBER_COOKIE } from '@/lib/virtual-classroom/session-cookie';
import type { BetaLiveSession } from '@/lib/beta-live/types';

export type ResourceAccess = { teacherId: string; host: boolean; trialSessionId?: string; trialGeneration?: number; actorId?: string };
export class ResourceError extends Error {
  constructor(message: string, public status = 403) { super(message); }
}
export async function resourceAccess(room?: string): Promise<ResourceAccess> {
  if (isPrivateTrialSessionId(room) && !room?.startsWith('vcs_trial_')) throw new ResourceError('Classroom unavailable');
  if (room?.startsWith('vcs_')) {
    const session = await getVirtualClassroomSessionById(room);
    if (!session) throw new ResourceError('Classroom unavailable');
    const jar = await cookies();
    const reader = await authorizeVirtualClassroomRuntimeReader({ session,
      hostCookie: jar.get(VC_HOST_COOKIE)?.value, memberCookie: jar.get(VC_MEMBER_COOKIE)?.value });
    if (!reader || !session.createdBy) throw new ResourceError('Classroom admission required');
    if (session.trialNative && (!reader.userId || !reader.trialGeneration)) throw new ResourceError('Trial admission required');
    return { teacherId: session.createdBy, host: reader.role === 'host', ...(session.trialNative ? {trialSessionId:session.id,trialGeneration:reader.trialGeneration!,actorId:reader.userId!} : {}) };
  }
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) throw new ResourceError('Sign in required', 401);
  if (room) {
    // Reuse SQL's current seat lease, ended-room and teacher-suspension checks.
    const { data, error } = await db.rpc('beta_live_command', { action: 'snapshot', sid: room, payload: {} });
    if (error || !data) throw new ResourceError('Classroom admission required');
    const session = data as BetaLiveSession;
    return { teacherId: session.teacher_id, host: session.teacher_id === user.id };
  }
  if (!isTeacher(user)) throw new ResourceError('Teacher access required');
  // Preparing content never grants hosting capability or changes tier limits.
  return { teacherId: user.id, host: true };
}
