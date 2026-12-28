import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createServiceRoleSupabase } from '@/lib/supabase/service-role-client';
import { betaDailyRequest, betaRoomName, closeBetaRoom, ejectBetaUsers, ensureBetaRoom } from '@/lib/beta-live/media';
import { endBetaClassSession, getBetaClassInvitation, linkBetaClassSession, requireBetaClassOwner } from '@/lib/beta-live/class-sessions';
import type { BetaLiveSession } from '@/lib/beta-live/types';

const command = z.object({
  action: z.enum(['create','join','snapshot','heartbeat','leave','end','present','answer','activities','content','quick_tool']),
  sessionId: z.uuid().optional(), invitation: z.uuid().optional(), classId: z.uuid().optional(),
  title: z.string().trim().min(1).max(160).optional(),
  activityId: z.uuid().nullable().optional(), screenIndex: z.number().int().min(0).max(10000).optional(),
  revision: z.number().int().min(0).optional(), answer: z.string().max(2000).optional(),
  tool: z.enum(['spin','show_timer','hide_timer','start_timer','stop_timer','adjust_timer']).optional(),
  participants: z.array(z.uuid()).max(3).optional(),
  deltaMs: z.union([z.literal(-15000), z.literal(15000)]).optional(),
});
export async function POST(request: Request) {
  // Cookie-authenticated mutation endpoint: reject cross-origin submissions.
  const expectedOrigin = new URL(process.env.APP_ORIGIN?.trim() || process.env.NEXT_PUBLIC_APP_ORIGIN?.trim() || request.url).origin;
  if (request.headers.get('origin') && request.headers.get('origin') !== expectedOrigin) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const parsed = command.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid classroom request' }, { status: 400 });
  const body = parsed.data;
  const db = await createClient().catch(() => null);
  if (!db) return NextResponse.json({error:'Classroom service unavailable. Please retry.'},{status:503});
  const { data: { user } } = await db.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const respond = (value: unknown, status = 200) => NextResponse.json(value, {
    status, headers: { 'Cache-Control': 'no-store' },
  });
  const run = async (action: string) => {
    const { data, error } = await db.rpc('beta_live_command', {
      action, sid: body.sessionId ?? null, payload: body,
    });
    if (error) throw error;
    return data as BetaLiveSession;
  };
  try {
    if (body.action === 'create') {
      if (!body.classId) return respond({ session: await run('create') });
      await requireBetaClassOwner(body.classId, user.id);
      const session = await run('create');
      await linkBetaClassSession(session, body.classId, user.id);
      return respond({ session });
    }
    if (body.action === 'activities') {
      const { data: allowed, error } = await db.rpc('beta_live_teacher', { uid: user.id });
      if (error || !allowed) return respond({ error: 'Beta teacher required' }, 403);
      const result = await db.from('studio_activities').select('id,title,format').eq('teacher_id', user.id)
        .in('format', ['multiple_choice','letter_mixup','flashcards','listen_and_choose','line_match','true_false','sentence_scramble','fill_blanks','wordsearch','crossword','memory','learning_track','explore_hotspots'])
        .order('updated_at', { ascending: false }).limit(100);
      if (result.error) throw result.error;
      return respond({ activities: result.data });
    }
    if (!body.sessionId) return respond({ error: 'Session required' }, 400);
    if (body.action === 'join') {
      if (!body.invitation) {
        const invitation = await getBetaClassInvitation(body.sessionId, user.id);
        if (invitation) body.invitation = invitation;
      }
      // Token expires before the seat lease. Expired seats are ejected BEFORE reuse.
      // Heartbeats cannot revive a seat once the SQL reap command marks it revoking.
      const exp = Math.floor(Date.now() / 1000) + 60;
      const reaped = await run('reap') as unknown as { users: string[]; claim: string };
      if (reaped.users.length) {
        const service = createServiceRoleSupabase();
        if (!service) throw new Error('Classroom seat cleanup is unavailable');
        await ejectBetaUsers(body.sessionId, reaped.users);
        const { error } = await service.from('beta_live_seats').delete().eq('session_id', body.sessionId)
          .eq('revoking', true).eq('cleanup_id', reaped.claim).in('user_id', reaped.users);
        if (error) throw error;
      }
      const session = await run('join');
      const room = await ensureBetaRoom(session);
      await run('snapshot'); // Recheck after external I/O; ending/suspending wins.
      if (exp <= Math.floor(Date.now() / 1000)) throw new Error('Join timed out. Please retry.');
      const host = session.teacher_id === user.id;
      const { token } = await betaDailyRequest<{ token: string }>('/meeting-tokens', { method: 'POST', body: {
        properties: { room_name: betaRoomName(session.id), user_id: user.id,
          user_name: host ? 'Teacher' : `Student ${user.id.slice(-4)}`, exp, is_owner: false,
          // Beta already has an explicit join step. A second lobby could outlive
          // the short-lived admission token and leave a reserved student seat.
          enable_prejoin_ui: false, enable_screenshare: host, enable_recording: false,
          permissions: { canAdmin: false, canSend: host ? ['video','audio','screenVideo','screenAudio'] : ['video','audio'] } },
      } });
      await run('snapshot');
      return respond({ session, token, roomUrl: room.url, host, serverNow: Date.now() });
    }
    let session: BetaLiveSession;
    if (body.action === 'quick_tool') {
      if (!body.tool || (body.tool === 'spin' && !body.participants?.length) ||
          (body.tool === 'adjust_timer' && body.deltaMs === undefined)) {
        return respond({ error: 'Invalid classroom tool' }, 400);
      }
      // Old Beta rooms may lack the intentionally deferred tools migration.
      // Recheck admission before reporting capability, then fail closed without
      // calling an absent RPC. Native classroom tools use their own controller.
      const current = await run('snapshot');
      if (current.teacher_id !== user.id) return respond({ error: 'Classroom host required' }, 403);
      const unavailable = () => respond({ error: 'These older classroom tools are unavailable in this room.' }, 410);
      if (!Number.isInteger(current.tools_revision)) return unavailable();
      const { data, error } = await db.rpc('beta_live_quick_tool', { sid: body.sessionId, payload: body });
      if (error?.code === 'PGRST202') return unavailable();
      if (error) throw error;
      session = data as BetaLiveSession;
    } else {
      session = await run(body.action === 'content' ? 'snapshot' : body.action);
    }
    if (body.action === 'end') {
      await endBetaClassSession(session.id, user.id);
      await closeBetaRoom(session.id);
    }
    if (body.action === 'leave') await ejectBetaUsers(session.id, [user.id]);
    if (body.action === 'content') {
      if (!session.activity_id) return respond({ activity: null });
      const service = createServiceRoleSupabase();
      if (!service) throw new Error('Classroom content is unavailable');
      const { data, error } = await service.from('studio_activities').select('id,title,format,pack')
        .eq('id', session.activity_id).eq('teacher_id', session.teacher_id).single();
      if (error) throw error;
      return respond({ activity: data });
    }
    const { data: responses, error } = await db.from('beta_live_responses').select('user_id,revision,answer')
      .eq('session_id', session.id).eq('revision', session.revision).order('user_id');
    if (error) throw error;
    return respond({ session, responses, serverNow: Date.now() });
  } catch (error) {
    const detail = error as { code?: string; message?: string };
    const status = detail.code === '42501' ? 403 : detail.code === 'P0001' ? 409 : 503;
    if (status === 503) console.error('[beta-live] Service failure', { action: body.action, code: detail.code || 'service_error' });
    return respond({ error: status === 503 ? 'Classroom service unavailable. Please retry.' : detail.message }, status);
  }
}
