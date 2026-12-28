import { beforeEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/liveblocks/auth/route';
const mocks=vi.hoisted(()=>({prepare:vi.fn(),allow:vi.fn(),access:vi.fn(), round:vi.fn(), classSession:vi.fn(), current:vi.fn(), doc:vi.fn(), card:vi.fn(), activity:vi.fn(), readOnly:false}));
vi.mock('@liveblocks/node',()=>({Liveblocks:class {prepareSession(...args:unknown[]){return mocks.prepare(...args)}}}));
vi.mock('@/lib/env/liveblocks-server',()=>({assertLiveblocksSecret:()=> 'isolated-test-placeholder'}));
vi.mock('next/headers',()=>({cookies:async()=>({get:()=>undefined})}));
vi.mock('@/lib/whiteboard/liveblocks/auth-policy',()=>({canAccessWhiteboardRoom:mocks.access}));
vi.mock('@/lib/whiteboard/server/legacy-round-access',()=>({oldWhiteboardIsReadOnly:async()=>mocks.readOnly,lookupOldWhiteboardRound:mocks.round}));
vi.mock('@/lib/supabase/server',()=>({createClient:async()=>({auth:{getUser:mocks.current}})}));
vi.mock('@/lib/document-activity/server/persistence',()=>({getDocumentRoundById:mocks.doc}));
vi.mock('@/lib/word-cards/server/persistence',()=>({getWordCardRoundByJoinCode:mocks.card}));
vi.mock('@/lib/virtual-classroom/server/session',()=>({getVirtualClassroomSessionById:mocks.classSession,getVirtualClassroomSessionByJoinCode:mocks.classSession}));
vi.mock('@/lib/virtual-classroom/server/activity-access',()=>({authorizeClassroomActivity:mocks.activity}));

beforeEach(()=>{vi.clearAllMocks();mocks.access.mockReturnValue(false);mocks.readOnly=false;vi.stubEnv("NEXT_PUBLIC_CLASSROOM_LEGACY_LIVE_TOOLS_DISABLED","false");mocks.current.mockResolvedValue({data:{user:{id:"fixture-user",app_metadata:{role:"teacher"},user_metadata:{display_name:"Fixture"}}}});mocks.round.mockResolvedValue({host_user_id:"fixture-user",class_id:null});mocks.prepare.mockReturnValue({FULL_ACCESS:['fixture-existing-permissions'],allow:mocks.allow,authorize:async()=>({status:200,body:'fixture'})})});
function request(room:string){return new Request('https://fixture.invalid/api/liveblocks/auth',{method:'POST',body:JSON.stringify({room,userId:'fixture-user',displayName:'Fixture',role:'host'})})}
it.each(['wke-board-game-ABC123','wke-live-game-ABC123'])('rejects retired rooms without minting a provider token: %s',async room=>{
  const result=await POST(request(room));expect(result.status).toBe(403);expect(mocks.prepare).not.toHaveBeenCalled();expect(mocks.allow).not.toHaveBeenCalled();
});
it('retains the authorization gate and existing permission policy for remaining whiteboards',async()=>{
  expect((await POST(request('wke-whiteboard-ABC234'))).status).toBe(403);
  expect(mocks.prepare).not.toHaveBeenCalled();
  mocks.access.mockReturnValue(true);
  expect((await POST(request('wke-whiteboard-ABC234'))).status).toBe(200);
  expect(mocks.allow).toHaveBeenCalledWith('wke-whiteboard-ABC234',['fixture-existing-permissions']);
});

it("denies native-class document and word-card SDK tokens before any provider call", async()=>{
  mocks.classSession.mockResolvedValue({id:"vcs_ABC123",classId:"class-a",classLinkedNativeRealtime:true});
  mocks.doc.mockResolvedValue({liveblocksRoomId:"wke-doc-vcs_ABC123-round1",sessionId:"vcs_ABC123"});
  mocks.card.mockResolvedValue({liveblocksRoomId:"wke-word-cards-ABC123",sessionId:"vcs_ABC123"});
  for(const id of ["wke-doc-vcs_ABC123-round1","wke-word-cards-ABC123"]) {
    expect((await POST(request(id))).status).toBe(403);
  }
  expect(mocks.prepare).not.toHaveBeenCalled();
  expect(mocks.activity).not.toHaveBeenCalled();
});
it("blocks every child product when archive-only is enabled; retains old room auth otherwise",async()=>{
  vi.stubEnv("NEXT_PUBLIC_CLASSROOM_LEGACY_LIVE_TOOLS_DISABLED","true");
  for(const id of ["wke-whiteboard-ABC234","wke-doc-vcs_ABC123-round1","wke-word-cards-ABC123"]) {
    expect((await POST(request(id))).status).toBe(403);
  }
  expect(mocks.prepare).not.toHaveBeenCalled();
  vi.stubEnv("NEXT_PUBLIC_CLASSROOM_LEGACY_LIVE_TOOLS_DISABLED","false");
  mocks.classSession.mockResolvedValue({id:"vcs_ABC123",classId:"class-a",classLinkedNativeRealtime:false});
  mocks.doc.mockResolvedValue({liveblocksRoomId:"wke-doc-vcs_ABC123-round1",sessionId:"vcs_ABC123"});
  mocks.activity.mockResolvedValue({userId:"fixture-user",role:"host",displayName:"Fixture"});
  expect((await POST(request("wke-doc-vcs_ABC123-round1"))).status).toBe(200);
});
