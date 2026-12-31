import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(), rpc: vi.fn(), getRoom: vi.fn(), authorize: vi.fn(),
}));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser: mocks.getUser }, rpc: mocks.rpc }) }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => ({ value: 'signed-cookie-fixture' }) }) }));
vi.mock('@/lib/virtual-classroom/server/session', () => ({ getVirtualClassroomSessionById: mocks.getRoom }));
vi.mock('@/lib/virtual-classroom/server/runtime-access', () => ({ authorizeVirtualClassroomRuntimeReader: mocks.authorize }));
import { resourceAccess } from './access';
const teacher = '10000000-0000-4000-8000-000000000001';
const room = '20000000-0000-4000-8000-000000000001';
beforeEach(() => { vi.clearAllMocks(); });
describe('native activity admission reuses classroom authorization', () => {
  it('allows the Beta owner and an admitted seat, but never accepts a role from the browser', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: teacher } } });
    mocks.rpc.mockResolvedValue({ data: { teacher_id: teacher } });
    expect(await resourceAccess(room)).toEqual({ teacherId: teacher, host: true });
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'synthetic-student' } } });
    expect(await resourceAccess(room)).toEqual({ teacherId: teacher, host: false });
    expect(mocks.rpc).toHaveBeenLastCalledWith('beta_live_command', { action: 'snapshot', sid: room, payload: {} });
  });
  it('rejects outsiders, expired seats, ended rooms and suspended teachers through the existing RPC', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: 'outsider' } } });
    mocks.rpc.mockResolvedValue({ error: { code: '42501' }, data: null });
    await expect(resourceAccess(room)).rejects.toThrow('admission');
  });
  it('requires current full-room admission including signed-out guests', async () => {
    mocks.getRoom.mockResolvedValue({ id: 'vcs_fixture', createdBy: teacher });
    mocks.authorize.mockResolvedValue({ role: 'member', userId: 'guest-synthetic' });
    expect(await resourceAccess('vcs_fixture')).toEqual({ teacherId: teacher, host: false });
    mocks.authorize.mockResolvedValue(null);
    await expect(resourceAccess('vcs_fixture')).rejects.toThrow('admission');
  });
  it('denies noncanonical private trial IDs before legacy Beta or native reads',async()=>{
    await expect(resourceAccess('VCS_TRIAL_fixture')).rejects.toThrow('Classroom unavailable');
    expect(mocks.getRoom).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('carries only the trusted trial seat generation from runtime authorization',async()=>{
    mocks.getRoom.mockResolvedValue({id:'vcs_trial_fixture',createdBy:teacher,trialNative:true});
    mocks.authorize.mockResolvedValue({role:'member',userId:'lease',trialGeneration:2});
    expect(await resourceAccess('vcs_trial_fixture')).toEqual({teacherId:teacher,host:false,trialSessionId:'vcs_trial_fixture',trialGeneration:2,actorId:'lease'});
    mocks.authorize.mockResolvedValue({role:'member',userId:'lease'});
    await expect(resourceAccess('vcs_trial_fixture')).rejects.toThrow('Trial admission required');
  });
  it('permits approved Light/Beta teachers to prepare content without granting live hosting', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: teacher, app_metadata: { role: 'teacher', teacher_tier: 'light', teacher_experience: 'beta', teacher_access_status: 'approved' } } } });
    expect(await resourceAccess()).toEqual({ teacherId: teacher, host: true });
    mocks.getUser.mockResolvedValue({ data: { user: { id: teacher, app_metadata: { role: 'student' } } } });
    await expect(resourceAccess()).rejects.toThrow('Teacher');
    mocks.getUser.mockResolvedValue({ data: { user: null } });
    await expect(resourceAccess(room)).rejects.toMatchObject({ status: 401 });
  });
});
