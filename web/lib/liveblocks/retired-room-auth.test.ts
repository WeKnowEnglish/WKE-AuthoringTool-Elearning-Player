import { beforeEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/liveblocks/auth/route';
const mocks=vi.hoisted(()=>({prepare:vi.fn(),allow:vi.fn(),access:vi.fn()}));
vi.mock('@liveblocks/node',()=>({Liveblocks:class {prepareSession(...args:unknown[]){return mocks.prepare(...args)}}}));
vi.mock('@/lib/env/liveblocks-server',()=>({assertLiveblocksSecret:()=> 'isolated-test-placeholder'}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>undefined})}));
vi.mock('@/lib/whiteboard/liveblocks/auth-policy',()=>({canAccessWhiteboardRoom:mocks.access}));
beforeEach(()=>{vi.clearAllMocks();mocks.access.mockReturnValue(false);mocks.prepare.mockReturnValue({FULL_ACCESS:['fixture-existing-permissions'],allow:mocks.allow,authorize:async()=>({status:200,body:'fixture'})})});
function request(room:string){return new Request('https://fixture.invalid/api/liveblocks/auth',{method:'POST',body:JSON.stringify({room,userId:'fixture-user',displayName:'Fixture',role:'host'})})}
it.each(['wke-board-game-ABC123','wke-live-game-ABC123'])('rejects retired rooms without minting a provider token: %s',async room=>{
  const result=await POST(request(room));expect(result.status).toBe(403);expect(mocks.prepare).not.toHaveBeenCalled();expect(mocks.allow).not.toHaveBeenCalled();
});
it('retains the authorization gate and existing permission policy for remaining whiteboards',async()=>{
  expect((await POST(request('wke-whiteboard-ABC123'))).status).toBe(403);
  expect(mocks.prepare).not.toHaveBeenCalled();
  mocks.access.mockReturnValue(true);
  expect((await POST(request('wke-whiteboard-ABC123'))).status).toBe(200);
  expect(mocks.allow).toHaveBeenCalledWith('wke-whiteboard-ABC123',['fixture-existing-permissions']);
});
