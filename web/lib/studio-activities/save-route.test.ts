import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks=vi.hoisted(()=>({teacher:vi.fn(),publish:vi.fn()}));
vi.mock('@/lib/studio-assets/publish',()=>({resolveStudioTeacherClient:mocks.teacher,StudioAssetAuthError:class extends Error{readonly status=401}}));
vi.mock('@/lib/studio-activities/publish',async()=>{const actual=await vi.importActual<typeof import('@/lib/studio-activities/publish')>('@/lib/studio-activities/publish');return {...actual,publishStudioActivity:mocks.publish};});
import { POST } from '@/app/api/studio/activities/route';
import { StudioActivityValidationError } from '@/lib/studio-activities/publish';
import { StudioAssetAuthError } from '@/lib/studio-assets/publish';
const client={},user={id:'authenticated-teacher'};
function request(body:unknown){return new Request('http://localhost/api/studio/activities',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});}
beforeEach(()=>{vi.clearAllMocks();mocks.teacher.mockResolvedValue({supabase:client,user});mocks.publish.mockResolvedValue({id:'saved'});});
describe('save retry route boundary',()=>{
 it('forwards the retry key with authenticated ownership, ignoring client teacher IDs',async()=>{const response=await POST(request({format:'vocabulary_list',pack:{},creation_key:'beta-vocabulary:one',teacher_id:'forged'}));expect(response.status).toBe(200);expect(mocks.publish).toHaveBeenCalledWith(client,user,expect.objectContaining({creationKey:'beta-vocabulary:one'}));});
 it('rejects a malformed key type before publish',async()=>{const response=await POST(request({creation_key:123}));expect(response.status).toBe(400);expect(mocks.publish).not.toHaveBeenCalled();});
 it('returns a content conflict as 409 instead of a generic 500',async()=>{mocks.publish.mockRejectedValue(new StudioActivityValidationError('Saved version differs',409));const response=await POST(request({creation_key:'draft'}));expect(response.status).toBe(409);expect(await response.json()).toEqual({error:'Saved version differs'});});
 it('does not publish for an unauthenticated request',async()=>{mocks.teacher.mockRejectedValue(new StudioAssetAuthError('Sign in required'));const response=await POST(request({creation_key:'draft'}));expect(response.status).toBe(401);expect(mocks.publish).not.toHaveBeenCalled();});
 it('forwards explicit revision guards including legacy null',async()=>{for(const expected of ['12345678-1234-4234-8234-123456789abc',null]){const response=await POST(request({id:'existing',expected_revision:expected}));expect(response.status).toBe(200);expect(mocks.publish).toHaveBeenLastCalledWith(client,user,expect.objectContaining({expectedRevision:expected}));}});
 it('rejects malformed revision guard types before publish',async()=>{for(const invalid of [12,{},[]]){const response=await POST(request({id:'existing',expected_revision:invalid}));expect(response.status).toBe(400);}expect(mocks.publish).not.toHaveBeenCalled();});
 it('preserves the legacy unkeyed request contract',async()=>{const response=await POST(request({format:'flashcards',pack:{}}));expect(response.status).toBe(200);expect(mocks.publish).toHaveBeenCalledWith(client,user,expect.objectContaining({creationKey:null,id:null}));});
});
