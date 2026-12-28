import { beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({
  user: { id: '10000000-0000-4000-8000-000000000001' } as {id:string} | null,
  rpc: vi.fn(), daily: vi.fn(), ensure: vi.fn(), close: vi.fn(), eject: vi.fn(),
  remove: vi.fn(), from: vi.fn(), classInvite: vi.fn(), linkClass: vi.fn(), endClass: vi.fn(), ownClass: vi.fn(),
}));
vi.mock('@/lib/beta-live/class-sessions', () => ({
  getBetaClassInvitation: state.classInvite, linkBetaClassSession: state.linkClass,
  endBetaClassSession: state.endClass, requireBetaClassOwner: state.ownClass,
}));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({
  auth: { getUser: async () => ({data:{user:state.user}}) }, rpc: state.rpc,
  from: state.from,
}) }));
vi.mock('@/lib/supabase/service-role-client', () => ({ createServiceRoleSupabase: () => ({from:state.from}) }));
vi.mock('@/lib/daily/client', () => ({dailyRequest:state.daily}));
vi.mock('@/lib/beta-live/media', () => ({
  betaDailyRequest: state.daily, betaRoomName: (id:string) => `wke-beta-${id}`, ensureBetaRoom:state.ensure,
  closeBetaRoom:state.close, ejectBetaUsers:state.eject,
}));
import { POST } from '@/app/api/beta-live/route';
const sid = '30000000-0000-4000-8000-000000000001';
const session = {id:sid,teacher_id:'10000000-0000-4000-8000-000000000001',status:'active',revision:0};
const request = (body:unknown, origin = 'https://wke.test') => POST(new Request('https://wke.test/api/beta-live',{
  method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body),
}));
beforeEach(() => {
  vi.clearAllMocks();
  state.user = {id:session.teacher_id};
  state.classInvite.mockResolvedValue(null); state.linkClass.mockResolvedValue({});
  state.ownClass.mockResolvedValue({}); state.endClass.mockResolvedValue(undefined);
  state.rpc.mockImplementation(async (_fn:string, args: {action:string}) => ({data:args.action === 'reap' ? {users:[]} : session,error:null}));
  state.ensure.mockResolvedValue({url:'https://example.daily.co/room'});
  state.daily.mockResolvedValue({token:'secret-token'});
  state.close.mockResolvedValue(undefined); state.eject.mockResolvedValue(undefined);
  const chain = {select:vi.fn(),eq:vi.fn(),order:vi.fn(),lte:vi.fn(),in:vi.fn(),delete:vi.fn(),then:undefined};
  chain.select.mockReturnValue(chain); chain.eq.mockReturnValue(chain); chain.lte.mockReturnValue(chain);
  chain.order.mockResolvedValue({data:[],error:null}); chain.delete.mockReturnValue(chain);
  chain.in.mockResolvedValue({data:[],error:null}); state.from.mockReturnValue(chain);
});
describe('beta classroom API', () => {
  it('launches from an owned class through the existing capped Beta create command', async () => {
    const classId = '40000000-0000-4000-8000-000000000001';
    expect((await request({action:'create',classId})).status).toBe(200);
    expect(state.ownClass).toHaveBeenCalledWith(classId, session.teacher_id);
    expect(state.rpc).toHaveBeenCalledWith('beta_live_command', expect.objectContaining({action:'create'}));
    expect(state.linkClass).toHaveBeenCalledWith(session, classId, session.teacher_id);
    state.ownClass.mockRejectedValue(Object.assign(new Error('Not your class'), {code:'42501'}));
    state.rpc.mockClear();
    expect((await request({action:'create',classId})).status).toBe(403);
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it('uses the enrolled website entry to supply the existing invitation before admission', async () => {
    state.user = {id:'20000000-0000-4000-8000-000000000001'};
    state.classInvite.mockResolvedValue(sid);
    expect((await request({action:'join',sessionId:sid})).status).toBe(200);
    expect(state.rpc).toHaveBeenCalledWith('beta_live_command',expect.objectContaining({
      action:'join',payload:expect.objectContaining({invitation:sid}),
    }));
    state.classInvite.mockRejectedValue(Object.assign(new Error('Not enrolled'), {code:'42501'}));
    state.daily.mockClear();
    expect((await request({action:'join',sessionId:sid})).status).toBe(403);
    expect(state.daily).not.toHaveBeenCalled();
  });
  it('retains the original explicit invitation flow', async () => {
    expect((await request({action:'join',sessionId:sid,invitation:sid})).status).toBe(200);
    expect(state.classInvite).not.toHaveBeenCalled();
  });

  it('rejects cross-origin mutations before touching auth or Daily', async () => {
    expect((await request({action:'create'},'https://other.test')).status).toBe(403);
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it('requires a signed-in account', async () => {
    state.user = null;
    expect((await request({action:'join',sessionId:sid})).status).toBe(401);
    expect(state.daily).not.toHaveBeenCalled();
  });
  it('rejects malformed commands', async () => {
    expect((await request({action:'present',sessionId:sid,screenIndex:-1})).status).toBe(400);
  });
  it('mints a room-bound non-owner token after admission, with a short join window', async () => {
    const response = await request({action:'join',sessionId:sid});
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const properties = state.daily.mock.calls[0][1].body.properties;
    expect(properties).toMatchObject({user_id:session.teacher_id,room_name:`wke-beta-${sid}`,is_owner:false,enable_prejoin_ui:false,enable_recording:false,enable_screenshare:true,permissions:{canAdmin:false}});
    expect(properties.exp).toBeLessThanOrEqual(Math.floor(Date.now()/1000)+60);
    expect(state.rpc.mock.calls.map(c => c[1].action)).toEqual(['reap','join','snapshot','snapshot']);
  });
  it('does not grant student screen sharing or owner powers', async () => {
    state.user = {id:'20000000-0000-4000-8000-000000000001'};
    expect((await request({action:'join',sessionId:sid})).status).toBe(200);
    expect(state.daily.mock.calls[0][1].body.properties).toMatchObject({enable_screenshare:false,is_owner:false,permissions:{canAdmin:false,canSend:['video','audio']}});
  });
  it('never mints tokens for a full or unauthorized session', async () => {
    state.rpc.mockResolvedValue({data:null,error:{code:'42501',message:'permission denied'}});
    expect((await request({action:'join',sessionId:sid})).status).toBe(403);
    expect(state.daily).not.toHaveBeenCalled();
  });
  it('blocks token delivery if the session ends during provisioning', async () => {
    state.rpc.mockImplementation(async (_fn:string, args:{action:string}) => args.action === 'snapshot'
      ? {error:{code:'P0001',message:'Session ended'}} : {data:args.action === 'reap' ? {users:[]} : session});
    expect((await request({action:'join',sessionId:sid})).status).toBe(409);
    expect(state.daily).not.toHaveBeenCalled();
  });
  it('does not release seats or mint tokens when Daily ejection fails', async () => {
    state.rpc.mockResolvedValue({data:{users:['old-student']}});
    state.eject.mockRejectedValue(new Error('Daily offline'));
    expect((await request({action:'join',sessionId:sid})).status).toBe(503);
    expect(state.from).not.toHaveBeenCalled();
    expect(state.daily).not.toHaveBeenCalled();
  });
  it('expires the room after committing end, and reports media failure for retry', async () => {
    state.close.mockRejectedValue(new Error('Daily offline'));
    expect((await request({action:'end',sessionId:sid})).status).toBe(503);
    expect(state.rpc).toHaveBeenCalledWith('beta_live_command',expect.objectContaining({action:'end'}));
    expect(state.close).toHaveBeenCalledWith(sid);
  });
});

describe('deferred legacy Beta quick-tool capability', () => {
  const command = {action:'quick_tool', sessionId:sid, tool:'show_timer'};
  it('returns an explicit unavailable response without invoking absent RPC or writing to rooms', async () => {
    const result = await request(command);
    expect(result.status).toBe(410);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(await result.json()).toMatchObject({error:'These older classroom tools are unavailable in this room.'});
    expect(state.rpc.mock.calls.map(call => call[0])).toEqual(['beta_live_command']);
    expect(state.rpc).toHaveBeenCalledWith('beta_live_command', expect.objectContaining({action:'snapshot',sid}));
    expect(state.from).not.toHaveBeenCalled();
  });
  it('checks current admitted host authority before exposing capability', async () => {
    state.user = {id:'20000000-0000-4000-8000-000000000001'};
    expect((await request(command)).status).toBe(403);
    expect(state.rpc.mock.calls.map(call => call[0])).toEqual(['beta_live_command']);
    state.rpc.mockRejectedValueOnce({code:'42501',message:'Classroom permission required'});
    expect((await request(command)).status).toBe(403);
  });
  it('preserves installed quick-tool capability and its original response shape', async () => {
    state.rpc.mockResolvedValue({data:{...session,tools_revision:0},error:null});
    const result = await request(command);
    expect(result.status).toBe(200);
    expect(state.rpc).toHaveBeenCalledWith('beta_live_quick_tool',{sid,payload:expect.objectContaining(command)});
    expect(await result.json()).toMatchObject({session:{tools_revision:0},responses:[]});
  });
  it('fails closed on exact PostgREST function-not-found but preserves retryable service errors', async () => {
    state.rpc.mockResolvedValueOnce({data:{...session,tools_revision:0},error:null})
      .mockResolvedValueOnce({data:null,error:{code:'PGRST202'}});
    expect((await request(command)).status).toBe(410);
    state.rpc.mockResolvedValueOnce({data:{...session,tools_revision:0},error:null})
      .mockResolvedValueOnce({data:null,error:{code:'XX000'}});
    expect((await request(command)).status).toBe(503);
  });
  it('preserves invalid tool validation without touching any RPC', async () => {
    expect((await request({action:'quick_tool',sessionId:sid,tool:'spin'})).status).toBe(400);
    expect(state.rpc).not.toHaveBeenCalled();
  });
});
