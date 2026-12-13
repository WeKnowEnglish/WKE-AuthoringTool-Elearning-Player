import 'server-only';
import { dailyRequest } from '@/lib/daily/client';
import { DailyApiError } from '@/lib/daily/types';
import type { BetaLiveSession } from './types';

export function betaDailyRequest<T>(path: string, init: NonNullable<Parameters<typeof dailyRequest>[1]> = {}) {
  return dailyRequest<T>(path, { ...init,
    fetchImpl: (input, options) => fetch(input, { ...options, signal: AbortSignal.timeout(10000) }),
  });
}

export const betaRoomName = (id: string) => `wke-beta-${id}`;
export function betaRoomProperties(session: BetaLiveSession) {
  return { exp: Math.floor(Date.parse(session.expires_at) / 1000), eject_at_room_exp: true,
    max_participants: 4, enforce_unique_user_ids: true, enable_knocking: false,
    enable_chat: false, enable_recording: false, enable_transcription_storage: false,
    enable_breakout_rooms: false, enable_screenshare: true };
}
export async function ensureBetaRoom(session: BetaLiveSession) {
  const name = betaRoomName(session.id);
  // Deterministic names make concurrent teacher/student room creation idempotent.
  try {
    return await betaDailyRequest<{ url: string }>('/rooms', { method: 'POST', body: {
      name, privacy: 'private', properties: betaRoomProperties(session),
    } });
  } catch (error) {
    if (!(error instanceof DailyApiError) || error.status !== 400) throw error;
    return betaDailyRequest<{ url: string }>(`/rooms/${name}`);
  }
}
export async function ejectBetaUsers(id: string, users: string[]) {
  if (!users.length) return;
  const path = `/rooms/${betaRoomName(id)}`;
  try {
    await betaDailyRequest(`${path}/eject`, { method: 'POST', body: { user_ids: users } });
  } catch (error) {
    if (!(error instanceof DailyApiError) || ![400,404].includes(error.status)) throw error;
    // Daily can reject ejection when no meeting is running. Verify absence before
    // releasing a seat; an arbitrary API failure must never increase capacity.
    try {
      const presence = await betaDailyRequest<{ total_count: number }>(`${path}/presence`);
      if (presence.total_count !== 0) throw error;
    } catch (presenceError) {
      if (!(presenceError instanceof DailyApiError) || presenceError.status !== 404) throw presenceError;
      // Confirm the room itself is absent, rather than assuming any 404 is safe.
      try { await betaDailyRequest(path); } catch (roomError) {
        if (roomError instanceof DailyApiError && roomError.status === 404) return;
        throw roomError;
      }
      throw error;
    }
  }
}
export async function closeBetaRoom(id: string) {
  try {
    await betaDailyRequest(`/rooms/${betaRoomName(id)}`, { method: 'POST', body: {
      // Daily requires a future expiry; allow API transit time, then eject all.
      properties: { exp: Math.floor(Date.now() / 1000) + 5, eject_at_room_exp: true },
    } });
  } catch (error) {
    if (!(error instanceof DailyApiError) || error.status !== 404) throw error;
  }
}
