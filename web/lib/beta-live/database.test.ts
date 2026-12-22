import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';

const teacher = '10000000-0000-4000-8000-000000000001';
const student = (n: number) => `20000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const beta = { role: 'teacher', teacher_tier: 'light', teacher_experience: 'beta', teacher_access_status: 'approved' };
let db: PGlite;
async function asUser<T>(uid: string | null, query: string, params: unknown[] = []) {
  return db.transaction(async tx => {
    await tx.exec('set local role authenticated');
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid || '']);
    return (await tx.query<T>(query, params)).rows;
  });
}
async function command(uid: string | null, action: string, sid: string | null = null, payload = {}) {
  const rows = await asUser<{ result: Record<string, unknown> }>(uid,
    'select public.beta_live_command($1, $2::uuid, $3::jsonb) as result', [action, sid, JSON.stringify(payload)]);
  return rows[0].result;
}
async function create() { return command(teacher, 'create'); }
async function join(n: number, s: Record<string, unknown>) {
  return command(student(n), 'join', s.id as string, { invitation: s.invitation });
}
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key, raw_app_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
    create table public.studio_activities(id uuid primary key, teacher_id uuid, title text, format text, pack jsonb);
    create table public.teacher_classes(id uuid primary key, teacher_id uuid, title text, archived_at timestamptz);
    create table public.class_enrollments(class_id uuid, student_id uuid, primary key(class_id, student_id));
    create publication supabase_realtime;`);
  await db.exec(readFileSync(new URL('../../supabase/migrations/20261204010000_beta_live_classroom.sql', import.meta.url), 'utf8'));
  await db.exec(readFileSync(new URL('../../supabase/migrations/20261222010000_beta_live_quick_tools.sql', import.meta.url), 'utf8'));
  await db.exec(readFileSync(new URL('../../supabase/migrations/20261223010000_beta_live_class_launch.sql', import.meta.url), 'utf8'));
}, 30000);
beforeEach(async () => {
  await db.exec('truncate auth.users, public.teacher_classes, public.class_enrollments, public.studio_activities, public.beta_live_sessions, public.beta_live_seats, public.beta_live_responses cascade');
  await db.query('insert into auth.users values($1, $2)', [teacher, beta]);
  for (let n = 1; n <= 8; n++) await db.query('insert into auth.users values($1, $2)', [student(n), { role: 'student' }]);
});
afterAll(async () => { await db.close(); });

describe('beta classroom SQL lifecycle and authorization', () => {
  it('discovers and admits only enrolled students to a linked Beta session', async () => {
    const classId = '30000000-0000-4000-8000-000000000001';
    await db.query('insert into public.teacher_classes values ($1, $2, $3, null)', [classId, teacher, 'Market practice']);
    for (let n = 1; n <= 4; n++) {
      await db.query('insert into public.class_enrollments values ($1, $2)', [classId, student(n)]);
    }
    await expect(command(teacher, 'create', null, { classId: student(8) })).rejects.toThrow('Classroom permission');
    await expect(command(student(1), 'create', null, { classId })).rejects.toThrow('Beta teacher required');
    const room = await command(teacher, 'create', null, { classId });
    const id = room.id as string;
    expect(room).toMatchObject({ class_id: classId, title: 'Market practice' });
    expect((await command(teacher, 'create', null, { classId })).id).toBe(id);
    await expect(create()).rejects.toThrow('End your current live session');
    const discovery = 'select * from public.beta_live_student_classes()';
    expect(await asUser(student(1), discovery)).toEqual([{ class_id: classId, session_id: id, session_title: 'Market practice' }]);
    expect(await asUser(student(5), discovery)).toEqual([]);
    await expect(join(5, room)).rejects.toThrow('Enrolled student required');
    await expect(asUser(student(5), "select public.beta_live_room_command('join', $1, '{}')", [id])).rejects.toThrow('permission denied');
    for (let n = 1; n <= 3; n++) await command(student(n), 'join', id);
    await expect(command(student(4), 'join', id)).rejects.toThrow('three students maximum');
    await db.query('delete from public.class_enrollments where student_id = $1', [student(1)]);
    await expect(command(student(1), 'heartbeat', id)).rejects.toThrow('Classroom permission required');
    expect(await asUser(student(1), discovery)).toEqual([]);
    await command(teacher, 'end', id);
    expect(await asUser(student(2), discovery)).toEqual([]);
  });
  it('limits quick tools to the room owner and keeps timer state separate from lesson revision', async () => {
    const room = await create();
    const id = room.id as string;
    await join(1, room);
    const tool = (uid: string, data: object) => asUser<{result: Record<string, unknown>}>(uid,
      'select public.beta_live_quick_tool($1::uuid, $2::jsonb) as result', [id, JSON.stringify(data)])
      .then(rows => rows[0].result);
    await expect(tool(student(1), { tool: 'show_timer' })).rejects.toThrow('Classroom host required');
    const shown = await tool(teacher, { tool: 'show_timer' });
    expect(shown).toMatchObject({ revision: 0, tools_revision: 1, lesson_timer: { visible: true, remainingMs: 60000 } });
    const started = await tool(teacher, { tool: 'start_timer' });
    expect(started.lesson_timer).toMatchObject({ visible: true, endsAt: expect.any(Number) });
    const adjusted = await tool(teacher, { tool: 'adjust_timer', deltaMs: 15000 });
    expect((adjusted.lesson_timer as { endsAt: number }).endsAt)
      .toBeGreaterThan((started.lesson_timer as { endsAt: number }).endsAt);
    await tool(teacher, { tool: 'stop_timer' });
    const snapshot = await command(student(1), 'snapshot', id);
    expect(snapshot).toMatchObject({ revision: 0, tools_revision: 4, lesson_timer: { visible: true, endsAt: null } });
    await expect(tool(teacher, { tool: 'adjust_timer', deltaMs: 1000000 })).rejects.toThrow('Invalid timer adjustment');
  });

  it('spins only admitted learner tiles and exhausts eligible choices before repeating', async () => {
    const room = await create();
    const id = room.id as string;
    await join(1, room);
    await join(2, room);
    const spin = () => asUser<{result: {roulette: {winner: string; sequence: string[]; startsAt: number; endsAt: number}}}>(teacher,
      'select public.beta_live_quick_tool($1::uuid, $2::jsonb) as result',
      [id, JSON.stringify({ tool: 'spin', participants: [student(2), teacher, student(3), student(1)] })])
      .then(rows => rows[0].result.roulette);
    const first = await spin();
    expect(first.sequence).toEqual([student(2), student(1)]);
    expect(first.endsAt - first.startsAt).toBe(2400);
    await expect(spin()).rejects.toThrow('already spinning');
    await db.query("update public.beta_live_sessions set roulette = jsonb_set(roulette, '{endsAt}', '0') where id = $1", [id]);
    const second = await spin();
    expect(second.winner).not.toBe(first.winner);
    expect([first.winner, second.winner].sort()).toEqual([student(1), student(2)]);
    const recovered = await command(student(2), 'snapshot', id);
    expect(recovered.roulette).toEqual(second);
  });

  it('creates one resumable session per beta teacher', async () => {
    const [a,b] = await Promise.all([create(),create()]);
    expect(a.id).toBe(b.id);
    expect(a.status).toBe('active');
  });
  it.each([
    { role: 'teacher', teacher_tier: 'plus', teacher_access_status: 'approved' },
    { ...beta, teacher_experience: undefined },
    { ...beta, teacher_access_status: 'suspended' },
    { ...beta, teacher_access_status: 'pending' },
    { ...beta, must_change_password: true },
    { role: 'student' },
  ])('does not extend hosting permissions to other account profiles: %j', async metadata => {
    await db.query('update auth.users set raw_app_meta_data=$1 where id=$2', [metadata,teacher]);
    await expect(create()).rejects.toThrow('Beta teacher required');
  });
  it('requires authentication and a correct invitation', async () => {
    const s = await create();
    await expect(command(null,'join',s.id as string,{invitation:s.invitation})).rejects.toThrow('Login required');
    await expect(command(student(1),'join',s.id as string)).rejects.toThrow('invitation required');
    await expect(command(student(1),'join',s.id as string,{invitation:teacher})).rejects.toThrow('invitation required');
  });
  it('admits only three students under queued simultaneous join requests', async () => {
    const s = await create();
    const results = await Promise.allSettled(Array.from({length:8},(_,n) => join(n+1,s)));
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(3);
    expect((await db.query('select * from beta_live_seats')).rows).toHaveLength(3);
    await expect(command(teacher,'join',s.id as string)).resolves.toMatchObject({id:s.id});
  });
  it('reconnects the same student without consuming another seat and restores state', async () => {
    const s = await create();
    await join(1,s); await join(2,s); await join(3,s);
    await command(student(1),'answer',s.id as string,{revision:0,answer:'I like apples.'});
    await expect(join(1,s)).resolves.toMatchObject({id:s.id});
    const rows = await asUser(student(1),'select answer from beta_live_responses');
    expect(rows).toEqual([{answer:'I like apples.'}]);
    expect((await db.query('select * from beta_live_seats')).rows).toHaveLength(3);
  });
  it('prevents student presentation, end, and arbitrary table writes', async () => {
    const s = await create(); await join(1,s);
    for (const action of ['present','end']) await expect(command(student(1),action,s.id as string)).rejects.toThrow('not permitted');
    await expect(asUser(student(1),"update beta_live_sessions set screen_index=2")).rejects.toThrow('permission denied');
    await expect(asUser(student(1),"insert into beta_live_seats(session_id,user_id) values($1,$2)",[s.id,student(4)])).rejects.toThrow('permission denied');
  });
  it('isolates responses and session reads between students and outsiders', async () => {
    const s = await create(); await join(1,s); await join(2,s);
    await command(student(1),'answer',s.id as string,{revision:0,answer:'Private response'});
    expect(await asUser(student(2),'select * from beta_live_responses')).toEqual([]);
    expect(await asUser(student(3),'select * from beta_live_sessions')).toEqual([]);
    expect(await asUser(teacher,'select answer from beta_live_responses')).toHaveLength(1);
  });
  it('rejects activities owned by another teacher and stale activity responses', async () => {
    const s = await create(); await join(1,s);
    const aid = '30000000-0000-4000-8000-000000000001';
    await db.query('insert into studio_activities values($1,$2,$3,$4,$5)',[aid,student(8),'Other bank','flashcards',{}]);
    await expect(command(teacher,'present',s.id as string,{activityId:aid})).rejects.toThrow('own bank');
    await command(teacher,'present',s.id as string,{activityId:null,screenIndex:0});
    await expect(command(student(1),'answer',s.id as string,{revision:0,answer:'old'})).rejects.toThrow('Activity changed');
  });
  it('does not recycle a disconnected seat until the server has ejected it', async () => {
    const s = await create(); await join(1,s); await join(2,s); await join(3,s);
    await db.query("update beta_live_seats set lease_until=now()-interval '1 second' where user_id=$1",[student(1)]);
    const reaped = await command(teacher,'reap',s.id as string);
    expect(reaped.users).toEqual([student(1)]);
    expect((await command(teacher,'reap',s.id as string)).users).toEqual([]);
    await expect(command(student(1),'heartbeat',s.id as string)).rejects.toThrow('permission required');
    await expect(join(4,s)).rejects.toThrow('Classroom full');
    // Trusted API deletes this revoking row only after successful Daily ejection.
    await db.query('delete from beta_live_seats where session_id=$1 and revoking',[s.id]);
    await expect(join(4,s)).resolves.toMatchObject({id:s.id});
  });
  it('keeps a leaving seat reserved until outstanding join tokens have expired', async () => {
    const s = await create(); await join(1,s);
    await command(student(1),'leave',s.id as string);
    expect((await command(teacher,'reap',s.id as string)).users).toEqual([]);
    await expect(join(1,s)).rejects.toThrow('being released');
  });
  it('ends idempotently, blocks rejoining and permits a fresh session', async () => {
    const s = await create(); await join(1,s);
    await command(teacher,'end',s.id as string); await command(teacher,'end',s.id as string);
    await expect(join(1,s)).rejects.toThrow('Session ended');
    expect((await create()).id).not.toBe(s.id);
  });
  it('checks suspension immediately for existing participants', async () => {
    const s = await create(); await join(1,s);
    await db.query('update auth.users set raw_app_meta_data=$1 where id=$2',[{...beta,teacher_access_status:'suspended'},teacher]);
    await expect(command(student(1),'snapshot',s.id as string)).rejects.toThrow('unavailable');
    expect(await asUser(student(1),'select * from beta_live_sessions')).toEqual([]);
  });
  it('rejects expired sessions and resumes with a new session', async () => {
    const s = await create();
    await db.query("update beta_live_sessions set expires_at=now()-interval '1 second' where id=$1",[s.id]);
    await expect(join(1,s)).rejects.toThrow('Session ended');
    expect((await create()).id).not.toBe(s.id);
  });
});
