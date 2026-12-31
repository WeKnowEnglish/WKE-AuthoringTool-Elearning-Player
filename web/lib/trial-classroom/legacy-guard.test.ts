import {expect,it,vi} from 'vitest';
import {isPrivateTrialSessionId,isPrivateTrialDailyRoom,isPrivateTrialSessionRow} from './legacy-guard';
it('reserves private IDs independently of schema or feature flag',()=>{
  expect(isPrivateTrialSessionId('vcs_trial_abcdef')).toBe(true);
  expect(isPrivateTrialSessionId('VCS_TRIAL_abcdef')).toBe(true);
  expect(isPrivateTrialSessionId('vcs_normal')).toBe(false);
  expect(isPrivateTrialSessionId('vcs_AABBCCDDEEFF')).toBe(false);
  expect(isPrivateTrialSessionRow({id:'another',trial_native:true})).toBe(true);
  expect(isPrivateTrialDailyRoom('wke-trial-preview-abc')).toBe(true);
  expect(isPrivateTrialDailyRoom('wke-d-abc')).toBe(false);
});
const service=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/supabase/service-role-client',()=>({createServiceRoleSupabase:service}));
import {getVirtualClassroomSessionById,updateVirtualClassroomSessionPhase,setVirtualClassroomSessionLesson,endVirtualClassroomSession} from '@/lib/virtual-classroom/server/session';
import {getClassroomRuntimeSnapshot} from '@/lib/virtual-classroom/server/runtime-snapshot';
it('fails closed on legacy read/phase/lesson/end/runtime calls without accessing database',async()=>{
  vi.stubEnv('NATIVE_TRIAL_ENABLED','false');
  const id='vcs_trial_abcdef';
  try {
  await expect(getVirtualClassroomSessionById(id)).resolves.toBeNull();
  await expect(updateVirtualClassroomSessionPhase(id,'ended')).resolves.toBeNull();
  await expect(setVirtualClassroomSessionLesson({sessionId:id,classLessonId:null})).resolves.toBeNull();
  await expect(endVirtualClassroomSession(id)).resolves.toBeNull();
  await expect(getClassroomRuntimeSnapshot(id)).resolves.toBeNull();
  for (const reserved of [id.toUpperCase(),id]) {
    await expect(getVirtualClassroomSessionById(reserved)).resolves.toBeNull();
    await expect(getClassroomRuntimeSnapshot(reserved)).resolves.toBeNull();
  }
  expect(service).not.toHaveBeenCalled();
  } finally { vi.unstubAllEnvs(); }
});
