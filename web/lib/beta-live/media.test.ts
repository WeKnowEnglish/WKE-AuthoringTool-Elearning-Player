import { beforeEach, describe, expect, it, vi } from 'vitest';
const request = vi.hoisted(() => vi.fn());
vi.mock('@/lib/daily/client', () => ({ dailyRequest: request }));
import { DailyApiError } from '@/lib/daily/types';
import { betaRoomProperties, closeBetaRoom, ejectBetaUsers, ensureBetaRoom } from './media';
import type { BetaLiveSession } from './types';
const session = { id: 'room', expires_at: '2026-12-04T18:00:00Z' } as BetaLiveSession;
beforeEach(() => { request.mockReset(); });
describe('beta Daily isolation and failure handling', () => {
  it('caps rooms at four with unique identities and no recording or guest knocking', () => {
    expect(betaRoomProperties(session)).toMatchObject({max_participants:4,enforce_unique_user_ids:true,
      enable_knocking:false,enable_recording:false,enable_transcription_storage:false,eject_at_room_exp:true});
  });
  it('reuses the same private room after concurrent creation', async () => {
    request.mockRejectedValueOnce(new DailyApiError('exists',400)).mockResolvedValueOnce({url:'https://example.daily.co/room'});
    await expect(ensureBetaRoom(session)).resolves.toHaveProperty('url');
    expect(request.mock.calls[0][1].body.privacy).toBe('private');
    expect(request.mock.calls[1][0]).toBe('/rooms/wke-beta-room');
  });
  it('does not swallow provisioning failures', async () => {
    request.mockRejectedValue(new DailyApiError('offline',502));
    await expect(ensureBetaRoom(session)).rejects.toThrow('offline');
  });
  it('ejects the authenticated identity without banning reconnects', async () => {
    request.mockResolvedValue({});
    await ejectBetaUsers('room',['student']);
    expect(request).toHaveBeenCalledWith('/rooms/wke-beta-room/eject',expect.objectContaining({method:'POST',body:{user_ids:['student']}}));
  });
  it('allows cleanup when Daily confirms an empty room', async () => {
    request.mockRejectedValueOnce(new DailyApiError('no meeting',400)).mockResolvedValueOnce({total_count:0});
    await expect(ejectBetaUsers('room',['student'])).resolves.toBeUndefined();
  });
  it('never frees a seat when ejection fails and participants remain', async () => {
    request.mockRejectedValueOnce(new DailyApiError('no meeting',400)).mockResolvedValueOnce({total_count:1});
    await expect(ejectBetaUsers('room',['student'])).rejects.toThrow('no meeting');
  });
  it('propagates an outage rather than guessing that a room is empty', async () => {
    request.mockRejectedValue(new DailyApiError('offline',502));
    await expect(ejectBetaUsers('room',['student'])).rejects.toThrow('offline');
  });
  it('expires media immediately on end, and permits retries after room removal', async () => {
    request.mockResolvedValueOnce({});
    await closeBetaRoom('room');
    expect(request.mock.calls[0][1].body.properties).toMatchObject({eject_at_room_exp:true});
    expect(request.mock.calls[0][1].body.properties.exp).toBeGreaterThan(Math.floor(Date.now()/1000));
    expect(request.mock.calls[0][1].body.properties.exp).toBeLessThanOrEqual(Math.floor(Date.now()/1000)+5);
    request.mockRejectedValueOnce(new DailyApiError('gone',404));
    await expect(closeBetaRoom('room')).resolves.toBeUndefined();
  });
});
