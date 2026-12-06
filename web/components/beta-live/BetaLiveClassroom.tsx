'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { BetaLiveResponse, BetaLiveSession } from '@/lib/beta-live/types';
import { betaLiveRequest } from './api';
import { BetaLiveMedia } from './BetaLiveMedia';
const Activity = dynamic(() => import('./BetaLiveActivity').then(m => m.BetaLiveActivity), { ssr: false });
type Snapshot = { session: BetaLiveSession; responses?: BetaLiveResponse[] };
type Admission = Snapshot & { token: string; roomUrl: string; host: boolean };
type ActivityChoice = { id: string; title: string; format: string };

export function BetaLiveClassroom({ sessionId, invitation, userId, initialSession = null }: { sessionId: string; invitation: string; userId: string; initialSession?: BetaLiveSession | null }) {
  const [admission, setAdmission] = useState<Admission | null>(null);
  const [session, setSession] = useState<BetaLiveSession | null>(initialSession);
  const sessionRef = useRef<BetaLiveSession | null>(initialSession);
  const [responses, setResponses] = useState<BetaLiveResponse[]>([]);
  const [activities, setActivities] = useState<ActivityChoice[]>([]);
  const [length, setLength] = useState(0);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const host = admission?.host ?? session?.teacher_id === userId;
  const apply = useCallback((snapshot: Snapshot) => {
    if (sessionRef.current && snapshot.session.revision < sessionRef.current.revision) return;
    if (snapshot.session.revision !== sessionRef.current?.revision) {
      setAnswer(''); setNotice(''); setResponses([]);
    }
    sessionRef.current = snapshot.session;
    setSession(snapshot.session);
    if (snapshot.responses) setResponses(snapshot.responses);
  }, []);
  const send = useCallback((action: string, payload: Record<string, unknown> = {}) => betaLiveRequest<Snapshot>({ action, sessionId, ...payload }), [sessionId]);
  const join = async () => {
    const current = ++generation.current;
    setAdmission(null); setBusy(true); setError(''); setNotice('');
    try {
      const result = await betaLiveRequest<Admission>({ action: 'join', sessionId, ...(invitation ? { invitation } : {}) });
      if (current !== generation.current) return;
      apply(result); setAdmission(result);
      if (result.host) {
        const data = await betaLiveRequest<{ activities: ActivityChoice[] }>({ action: 'activities' });
        if (current === generation.current) setActivities(data.activities);
      }
    } catch (e) { if (current === generation.current) setError((e as Error).message); }
    finally { if (current === generation.current) setBusy(false); }
  };
  useEffect(() => {
    if (!admission) return;
    let disposed = false;
    let inFlight = false;
    let pending = false;
    const refresh = async () => {
      if (disposed) return;
      if (inFlight) { pending = true; return; }
      inFlight = true;
      try {
        const data = await send('heartbeat');
        if (!disposed) { apply(data); setError(''); }
      } catch (e) {
        if (!disposed) {
          setError((e as Error).message);
          if ([401,403,409].includes((e as { status: number }).status)) {
            generation.current++; setAdmission(null);
          }
        }
      } finally {
        inFlight = false;
        if (pending && !disposed) { pending = false; void refresh(); }
      }
    };
    const db = createClient();
    // Postgres changes are notifications only; always recover authoritative SQL state.
    const channel = db.channel(`beta-live:${sessionId}:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'beta_live_sessions', filter: `id=eq.${sessionId}` }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'beta_live_responses', filter: `session_id=eq.${sessionId}` }, () => void refresh())
      .subscribe(status => { if (status === 'SUBSCRIBED') void refresh(); });
    const timer = window.setInterval(() => void refresh(), 20000);
    window.addEventListener('online', refresh);
    void refresh();
    return () => {
      disposed = true; window.clearInterval(timer); window.removeEventListener('online', refresh); void db.removeChannel(channel);
    };
  }, [admission, sessionId, userId, send, apply]);
  const present = async (activityId: string | null, screenIndex = 0) => {
    setBusy(true); setError('');
    try { apply(await send('present', { activityId, screenIndex })); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const leave = async () => {
    generation.current++; setAdmission(null); setNotice('You have left the session.');
    try { await send('leave'); } catch (e) { setError((e as Error).message); }
  };
  const end = async () => {
    setBusy(true);
    try { apply(await send('end')); generation.current++; setAdmission(null); setNotice('Session ended for everyone.'); }
    catch (e) { setError(`${(e as Error).message} Use End session again to retry closing video.`); }
    finally { setBusy(false); }
  };
  return <main className="mx-auto max-w-6xl space-y-4 p-4 text-slate-900">
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
      <div><p className="text-sm font-semibold text-teal-800">We Know English · Live</p>
        <h1 className="text-xl font-bold">{session?.title || 'Small-group English'}</h1>
        <p className="text-sm">One teacher · {session?.student_count ?? 0}/3 students · free teacher beta</p></div>
      <Link href={host ? '/teacher/beta/live' : '/primary'} className="text-sm underline">Back to account</Link>
    </header>
    <p role="status" className="text-sm">{notice}</p>
    {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-amber-950">{error}</p>}
    {host && session && !admission && <button disabled={busy} onClick={() => void end()}>End session</button>}
    {!admission ? <section className="rounded-xl border bg-white p-5">
      <p className="mb-3">Join with your usual account. Allow your camera and microphone when prompted.</p>
      <button disabled={busy} className="rounded-full bg-teal-800 px-5 py-2 font-semibold text-white disabled:opacity-50" onClick={() => void join()}>{busy ? 'Joining…' : 'Join / reconnect'}</button>
    </section> : <>
      <BetaLiveMedia key={admission.token} roomUrl={admission.roomUrl} token={admission.token} host={admission.host} onLeave={() => void leave()} />
      {host && session && <section className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-3 text-sm" aria-label="Teaching controls">
        <button onClick={async () => {
          try {
            await navigator.clipboard.writeText(`${window.location.origin}/beta-live/${session.id}?invite=${session.invitation}`);
            setNotice('Invitation copied. Students sign in with their existing accounts.');
          } catch { setError('Could not copy. Please try again.'); }
        }}>Copy student invitation</button>
        <label>Activity <select value={session.activity_id || ''} disabled={busy} onChange={e => void present(e.target.value || null)}>
          <option value="">Blank classroom / screen share</option>
          {activities.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
        </select></label>
        <button disabled={busy || !session.activity_id || session.screen_index <= 0} onClick={() => void present(session.activity_id, session.screen_index - 1)}>Previous</button>
        <span>{length ? `${session.screen_index + 1} / ${length}` : ''}</span>
        <button disabled={busy || !session.activity_id || session.screen_index + 1 >= length} onClick={() => void present(session.activity_id, session.screen_index + 1)}>Next</button>
        <button disabled={busy} className="text-red-800" onClick={() => void end()}>End session</button>
      </section>}
      {session && <section className="min-h-64 overflow-hidden rounded-xl border bg-white" aria-label="Shared learning activity">
        <Activity key={session.activity_id || 'blank'} session={session} onLength={setLength} />
      </section>}
      {session && <section className="rounded-xl border bg-white p-4">
        {host ? <><h2 className="font-bold">Student responses</h2><p className="text-xs text-slate-600">Use responses to check understanding and give feedback. Responses are not automatically graded.</p>
          {responses.length ? responses.map(r => <p key={r.user_id} className="mt-2 whitespace-pre-wrap">Student {r.user_id.slice(-4)}: {r.answer}</p>) : <p className="mt-2 text-sm">Waiting for student responses.</p>}</> : <form onSubmit={async e => {
          e.preventDefault(); setBusy(true); setError('');
          try { apply(await send('answer', { revision: session.revision, answer })); setNotice('Response sent to your teacher.'); }
          catch (err) { setError((err as Error).message); }
          finally { setBusy(false); }
        }}><label className="block font-semibold" htmlFor="beta-answer">Share your answer or ask a question</label>
          <textarea id="beta-answer" maxLength={2000} value={answer} onChange={e => setAnswer(e.target.value)} className="my-2 w-full rounded-lg border p-2" />
          <button disabled={busy || !answer.trim()} type="submit">Send to teacher</button>
          {responses.find(r => r.user_id === userId) && <p className="mt-2 text-sm">Saved response: {responses.find(r => r.user_id === userId)?.answer}</p>}
        </form>}
      </section>}
    </>}
  </main>;
}
