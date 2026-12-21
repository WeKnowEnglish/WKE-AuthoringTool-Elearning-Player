'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { BetaLiveResponse, BetaLiveSession } from '@/lib/beta-live/types';
import { betaLiveRequest } from './api';
import { BetaLiveMedia } from './BetaLiveMedia';
import styles from './BetaStudyWorkspace.module.css';
import { classroomVideoShellClass, classroomWorkspaceClass } from '@/components/virtual-classroom/classroom-layout';
import { ClassroomControlButton, ClassroomPanel } from '@/components/virtual-classroom/ClassroomControls';
import { resolveTeacherThemeCssVars, teacherThemeStore } from '@/lib/teacher-theme';
import { dailyThemeFromTeacherTheme } from '@/lib/daily/theme-from-teacher';
const DailyStudyMedia = dynamic(() => import('./BetaDailyStudyMedia').then(m => m.BetaDailyStudyMedia), { ssr: false });
const Activity = dynamic(() => import('./BetaLiveActivity').then(m => m.BetaLiveActivity), { ssr: false });
type Snapshot = { session: BetaLiveSession; responses?: BetaLiveResponse[] };
type Admission = Snapshot & { token: string; roomUrl: string; host: boolean };
type ActivityChoice = { id: string; title: string; format: string };

export function BetaLiveClassroom({ sessionId, invitation, userId, initialSession = null, previewStudy = false }: { sessionId: string; invitation: string; userId: string; initialSession?: BetaLiveSession | null; previewStudy?: boolean }) {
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
  const [view, setView] = useState<'meeting' | 'learn'>(initialSession?.activity_id ? 'learn' : 'meeting');
  const [panel, setPanel] = useState<'activities' | 'responses' | null>(null);
  const activityStage = useRef<HTMLElement>(null);
  const focusStudyStage = useRef(false);
  useEffect(() => {
    if (view === 'learn' && !panel && focusStudyStage.current) {
      focusStudyStage.current = false;
      activityStage.current?.focus();
    }
  }, [panel, view]);
  const [mobileVideoOpen, setMobileVideoOpen] = useState(false);
  const [teacherMediaDock, setTeacherMediaDock] = useState<HTMLDivElement | null>(null);
  const theme = useSyncExternalStore(teacherThemeStore.subscribe, teacherThemeStore.getSnapshot, teacherThemeStore.getServerSnapshot);
  const themeVars = useMemo(() => resolveTeacherThemeCssVars(theme) as CSSProperties, [theme]);
  const dailyTheme = useMemo(() => dailyThemeFromTeacherTheme(theme), [theme]);
  const generation = useRef(0);
  const host = admission?.host ?? session?.teacher_id === userId;
  const apply = useCallback((snapshot: Snapshot) => {
    if (sessionRef.current && snapshot.session.revision < sessionRef.current.revision) return;
    // A newly presented activity opens Learn for everyone. Switching one's own
    // video layout does not change the shared activity, responses or media call.
    if (snapshot.session.activity_id && snapshot.session.activity_id !== sessionRef.current?.activity_id) setView('learn');
    if (snapshot.session.revision !== sessionRef.current?.revision) {
      setAnswer(''); setNotice(''); setResponses([]);
    }
    sessionRef.current = snapshot.session;
    setSession(snapshot.session);
    if (snapshot.responses) setResponses(snapshot.responses);
  }, []);
  const send = useCallback((action: string, payload: Record<string, unknown> = {}) => betaLiveRequest<Snapshot>({ action, sessionId, ...payload }), [sessionId]);
  useEffect(() => {
    if (!panel) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setPanel(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [panel]);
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
            generation.current++; setAdmission(null); setBusy(false); setPanel(null);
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
    const attempt = generation.current;
    try {
      const snapshot = await send('present', { activityId, screenIndex });
      if (attempt !== generation.current) return false;
      apply(snapshot);
      return true;
    } catch (e) {
      if (attempt === generation.current) setError((e as Error).message);
      return false;
    } finally {
      if (attempt === generation.current) setBusy(false);
    }
  };
  const showStudyActivity = () => {
    focusStudyStage.current = view === 'meeting';
    setView('learn');
    setMobileVideoOpen(false);
    setPanel(null);
  };
  const leave = async () => {
    generation.current++; setAdmission(null); setBusy(false); setPanel(null); setNotice('You have left the session.');
    try { await send('leave'); } catch (e) { setError((e as Error).message); }
  };
  const end = async () => {
    setBusy(true);
    try { apply(await send('end')); generation.current++; setAdmission(null); setNotice('Session ended for everyone.'); }
    catch (e) { setError(`${(e as Error).message} Use End session again to retry closing video.`); }
    finally { setBusy(false); }
  };
  const copyInvitation = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/beta-live/${session.id}?invite=${session.invitation}`);
      setNotice('Invitation copied. Students sign in with their existing accounts.');
    } catch { setError('Could not copy. Please try again.'); }
  };
  const openActivities = async () => {
    setPanel('activities');
    try {
      const data = await betaLiveRequest<{ activities: ActivityChoice[] }>({ action: 'activities' });
      setActivities(data.activities);
    } catch (e) { setError((e as Error).message); }
  };
  const smallButton = `min-h-10 rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50 ${styles.headerAction}`;
  const backHref = host ? '/teacher/beta/live' : '/primary';
  const sessionTitle = session?.title || 'Virtual Classroom';
  const studyEnabled = previewStudy || process.env.NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT === 'true';
  const studyLayout = view === 'learn' && studyEnabled;
  const customDaily = studyEnabled && (previewStudy || process.env.NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA === 'true');

  const feedback = <>
    {notice ? <p role="status" className="pointer-events-none fixed left-1/2 top-3 z-[60] w-max max-w-[90vw] -translate-x-1/2 rounded-xl border border-teal-200 bg-white px-4 py-2 text-center text-sm text-teal-950 shadow-lg">{notice}</p> : null}
    {error ? <p role="alert" className="fixed left-1/2 top-3 z-[60] w-max max-w-[90vw] -translate-x-1/2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950 shadow-lg">{error}</p> : null}
  </>;

  if (!admission) return <main data-classroom-shell="beta" style={themeVars} className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-slate-50 to-teal-50 p-5 text-slate-900">
    {feedback}
    <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">We Know English · Virtual Classroom</p>
      <h1 className="mt-2 text-2xl font-bold">{session?.status === 'ended' ? 'Session ended' : sessionTitle}</h1>
      <p className="mt-2 text-sm text-slate-600">One teacher · {session?.student_count ?? 0}/3 students</p>
      {session?.status !== 'ended' ? <>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">Join with your usual account. Set up your camera and microphone in the video panel, then switch between Meeting and Learn.</p>
        <button disabled={busy} className="mt-6 min-h-11 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50" onClick={() => void join()}>{busy ? 'Joining…' : 'Join / reconnect'}</button>
        {host && session ? <button className="mt-3 block min-h-11 w-full rounded-lg px-3 text-sm font-bold text-red-800 disabled:opacity-50" disabled={busy} onClick={() => void end()}>End session</button> : null}
      </> : <p className="mt-4 text-sm text-slate-600">This classroom has been closed by the teacher.</p>}
      <Link href={backHref} className="mt-5 block text-sm font-semibold text-slate-600 underline">Back to account</Link>
    </section>
  </main>;

  return <div data-classroom-shell="beta" data-study-layout={studyLayout ? (host ? "teacher" : "learner") : undefined}
    style={themeVars} className={`${classroomWorkspaceClass} ${styles.workspace}`}>
    {feedback}
    {/* This panel stays in the same React position in both views: resizing never rejoins video. */}
    <aside aria-label={view === 'meeting' ? 'Meeting video' : 'Class video dock'}
      className={`${classroomVideoShellClass(view === 'meeting' ? 'stage' : 'dock', true, mobileVideoOpen)} ${styles.video}`}>
      <header className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${styles.header}`}>
        <div className={`min-w-0 ${styles.identity}`}>
          <span className={styles.brand}>WeKnow English</span>
          <div className="min-w-0">
            <h1 className={`truncate text-sm font-bold ${styles.title}`}>{sessionTitle}</h1>
            <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--teacher-muted)' }}>{view === 'meeting' ? 'Meeting' : 'Class video'} · {session?.student_count ?? 0}/3 students</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p role="status" className={styles.connection}>
            <span className={styles.connectionPending}>Connecting video…</span>
            <span className={styles.connectionLive}>Live</span>
            <span className={styles.connectionError}>Video needs attention</span>
          </p>
          <button type="button" className={smallButton} onClick={() => { setView(view === 'meeting' ? 'learn' : 'meeting'); setMobileVideoOpen(false); }}>{view === 'meeting' ? 'Learn' : 'Meeting'}</button>
          {host && view === 'meeting' ? <button type="button" aria-label="Copy student invitation" className={smallButton} onClick={() => void copyInvitation()}>Copy invitation</button> : null}
          {host ? <button type="button" disabled={busy} className={`min-h-10 rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50 ${styles.endAction}`} onClick={() => void end()}>End session</button> : null}
          <button type="button" className={smallButton} onClick={() => void leave()}>Leave classroom</button>
          {view === 'learn' && mobileVideoOpen ? <button type="button" className={`${smallButton} sm:hidden`} onClick={() => setMobileVideoOpen(false)}>Hide video</button> : null}
        </div>
      </header>
      {customDaily ? <DailyStudyMedia key={admission.token} className={styles.media} roomUrl={admission.roomUrl} token={admission.token}
        host={host} teacherId={admission.session.teacher_id} study={studyLayout} dock={teacherMediaDock} onReconnect={() => void join()} />
        : <BetaLiveMedia className={styles.media} frameClassName={styles.frame} study={studyLayout} key={admission.token} roomUrl={admission.roomUrl} token={admission.token} theme={dailyTheme} onReconnect={() => void join()} />}
      {studyEnabled && host && view === 'meeting' ? <nav aria-label="Meeting teaching actions"
        className="flex shrink-0 justify-center border-t border-slate-300 bg-slate-50 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button type="button" disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
          onClick={() => void openActivities()}><BookOpen size={17} aria-hidden="true" />Open activity</button>
      </nav> : null}
    </aside>

    <div className={`${view === 'meeting' ? 'hidden' : 'flex'} relative min-h-0 min-w-0 flex-1 flex-col ${styles.body}`}>
      <main className={`flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden p-3 pb-24 sm:p-4 sm:pb-24 ${styles.stage}`}>
        <section aria-label="Teaching controls" className={`flex shrink-0 flex-wrap items-center justify-between gap-2 ${styles.teaching}`}>
          <div className={`inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm ${styles.sectionLabel}`}>
            <span className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-bold text-white">Activities</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {host ? <button type="button" disabled={busy} className={`min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 disabled:opacity-50 ${styles.chooseActivity}`} onClick={() => void openActivities()}>Choose activity</button> : null}
            {host && session?.activity_id ? <>
              <button type="button" aria-label="Previous" title="Previous page" disabled={busy || session.screen_index <= 0} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 disabled:opacity-40" onClick={() => void present(session.activity_id, session.screen_index - 1)}><ChevronLeft className="h-4 w-4" /></button>
              <span className="text-xs font-semibold text-slate-600">{length ? `${session.screen_index + 1} / ${length}` : ''}</span>
              <button type="button" aria-label="Next" title="Next page" disabled={busy || session.screen_index + 1 >= length} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 disabled:opacity-40" onClick={() => void present(session.activity_id, session.screen_index + 1)}><ChevronRight className="h-4 w-4" /></button>
            </> : null}
          </div>
        </section>
        <section ref={activityStage} tabIndex={-1} aria-label="Shared learning activity" className={`relative flex min-h-0 flex-1 flex-col overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm ${styles.activity}`}>
          {session?.activity_id ? <Activity key={session.activity_id} session={session} onLength={setLength} /> : <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <BookOpen className="h-10 w-10 text-teal-700" aria-hidden />
            <h2 className="text-xl font-bold text-slate-900">Ready to learn</h2>
            <p className="max-w-sm text-sm text-slate-600">{host ? 'Choose an activity from My activities, or switch to Meeting to share your screen.' : 'Your teacher will open an activity here. Your video call stays connected.'}</p>
            {host ? <button type="button" className={`min-h-11 rounded-lg bg-teal-800 px-4 text-sm font-bold text-white ${styles.emptyPicker}`} onClick={() => void openActivities()}>Open My activities</button> : null}
          </div>}
        </section>
      </main>
      <div className={`pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-3 ${styles.controls}`}>
        <nav aria-label="Classroom controls" className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur">
          {customDaily && host ? <div ref={setTeacherMediaDock} className={styles.mediaDock} /> : null}
          {host ? <h2 className={styles.dockTitle}>Teacher tools</h2> : null}
          {host ? <div className={styles.duplicatePicker}><ClassroomControlButton label="Activities" active={panel === 'activities'} onClick={() => void openActivities()} /></div> : <ClassroomControlButton label="Lesson" active={!panel} onClick={() => setPanel(null)} />}
          <ClassroomControlButton label={host ? 'Responses' : 'Answer'} active={panel === 'responses'} badge={host && responses.length ? String(responses.length) : null} onClick={() => setPanel('responses')} />
          {host ? <button type="button" aria-label="Copy student invitation" className="min-w-[4.5rem] rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100" onClick={() => void copyInvitation()}>Copy invitation</button> : null}
        </nav>
      </div>
    </div>
    {view === 'learn' && !mobileVideoOpen ? <button type="button" className="fixed bottom-20 right-3 z-40 min-h-11 rounded-full border border-slate-300 bg-white px-4 text-xs font-bold text-slate-800 shadow-md sm:hidden" onClick={() => setMobileVideoOpen(true)}>Video</button> : null}

    {panel === 'activities' && host ? <ClassroomPanel manageFocus={studyEnabled} title="My activities" onClose={() => setPanel(null)}>
      <p className="mb-3 text-sm text-slate-600">Choose a saved activity for everyone. Students follow the page you present.</p>
      <label className="block text-sm font-bold text-slate-800">Activity
        <select value={session?.activity_id || ''} disabled={busy} className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal" onChange={async e => {
          const activityId = e.target.value || null;
          if (!(await present(activityId))) return;
          if (activityId) showStudyActivity();
          else setPanel(null);
        }}>
          <option value="">Blank classroom / screen share</option>
          {activities.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
        </select>
      </label>
      {view === 'meeting' && session?.activity_id ? <button type="button" disabled={busy}
        className="mt-3 min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold disabled:opacity-50"
        onClick={showStudyActivity}>Return to current activity</button> : null}
      {!activities.length ? <p className="mt-3 text-sm text-slate-600">Save an activity from the WKE Library to My activities before teaching.</p> : null}
    </ClassroomPanel> : null}
    {panel === 'responses' && session ? <ClassroomPanel manageFocus={studyLayout} title={host ? 'Student responses' : 'Your answer'} onClose={() => setPanel(null)}>
      {host ? <>
        <p className="text-xs text-slate-600">Use responses to check understanding and give feedback. Only you see all student answers.</p>
        {responses.length ? responses.map(r => <div key={r.user_id} className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3"><p className="text-xs font-bold text-slate-700">Student {r.user_id.slice(-4)}</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">{r.answer}</p></div>) : <p className="mt-4 text-sm text-slate-600">Waiting for student responses.</p>}
      </> : <form onSubmit={async e => {
        e.preventDefault(); setBusy(true); setError('');
        try { apply(await send('answer', { revision: session.revision, answer })); setNotice('Response sent to your teacher.'); }
        catch (err) { setError((err as Error).message); }
        finally { setBusy(false); }
      }}>
        <label className="block text-sm font-bold text-slate-800" htmlFor="beta-answer">Share your answer or ask a question</label>
        <textarea id="beta-answer" maxLength={2000} value={answer} onChange={e => setAnswer(e.target.value)} className="my-3 min-h-28 w-full rounded-lg border border-slate-300 p-3 text-sm" />
        <button disabled={busy || !answer.trim()} type="submit" className="min-h-11 rounded-lg bg-slate-900 px-4 text-sm font-bold text-white disabled:opacity-50">Send to teacher</button>
        {responses.find(r => r.user_id === userId) ? <p className="mt-3 text-sm text-slate-600">Saved response: {responses.find(r => r.user_id === userId)?.answer}</p> : null}
      </form>}
    </ClassroomPanel> : null}
  </div>;
}
