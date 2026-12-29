'use client';
import { BrandLockup } from "@/components/landing/BrandMark";
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { useRoomResource } from '@/lib/classroom-resources/client';
import { ClassroomActivityChooser, ClassroomActivityTrigger } from '@/components/virtual-classroom/ClassroomActivityChooser';
import { RoomResourceStage } from '@/components/classroom-resources/RoomResourceStage';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { DailyCall } from '@daily-co/daily-js';
import { useBetaDailyStudy, type BetaRoomView } from '@/lib/beta-live/use-beta-daily-study';
import { ClassroomLearnBoard } from '@/components/virtual-classroom/ClassroomLearnBoard';
import type { BetaLiveResponse, BetaLiveSession } from '@/lib/beta-live/types';
import { betaLiveRequest } from './api';
import { BetaLiveMedia } from './BetaLiveMedia';
import { BetaTimer, BetaTools } from './BetaQuickTools';
import type { BetaPreviewMode } from '@/lib/beta-live/preview-mode';
import type { BetaQuickTool } from '@/lib/beta-live/quick-tools';
import styles from '@/components/virtual-classroom/ClassroomRoom.module.css';
import { ClassroomRoom, ClassroomRoomHeader } from '@/components/virtual-classroom/ClassroomRoom';
import { classroomVideoShellClass } from '@/components/virtual-classroom/classroom-layout';
import { ClassroomControlButton, ClassroomPanel } from '@/components/virtual-classroom/ClassroomControls';
import { resolveTeacherThemeCssVars, teacherThemeStore } from '@/lib/teacher-theme';
import { dailyThemeFromTeacherTheme } from '@/lib/daily/theme-from-teacher';
const DailyStudyMedia = dynamic(() => import('@/components/virtual-classroom/daily/ClassroomDailyMedia').then(m => m.ClassroomDailyMedia), { ssr: false });
const Activity = dynamic(() => import('./BetaLiveActivity').then(m => m.BetaLiveActivity), { ssr: false });
type Snapshot = { session: BetaLiveSession; responses?: BetaLiveResponse[]; serverNow?: number };
type Admission = Snapshot & { token: string; roomUrl: string; host: boolean };
type ActivityChoice = { id: string; title: string; format: string };

export function BetaLiveClassroom({ sessionId, invitation, userId, initialSession = null, previewMode = null }: { sessionId: string; invitation: string; userId: string; initialSession?: BetaLiveSession | null; previewMode?: BetaPreviewMode }) {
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
  const [view, setView] = useState<BetaRoomView>(initialSession?.activity_id ? 'learn' : 'meeting');
  const [dailyCall, setDailyCall] = useState<DailyCall | null>(null);
  const [shareFocused, setShareFocused] = useState(false);
  const [panel, setPanel] = useState<'activities' | 'responses' | null>(null);
  const activityStage = useRef<HTMLElement>(null);
  const videoStage = useRef<HTMLElement>(null);
  const focusStudyStage = useRef(false);
  useEffect(() => {
    if (!panel && focusStudyStage.current) {
      focusStudyStage.current = false;
      if (view === 'learn') activityStage.current?.focus();
      else videoStage.current?.querySelector<HTMLButtonElement>('[aria-label="Classroom controls"]')?.focus();
    }
  }, [panel, view]);
  const [mobileVideoOpen, setMobileVideoOpen] = useState(false);
  const [teacherMediaDock, setTeacherMediaDock] = useState<HTMLDivElement | null>(null);
  const [headerClock, setHeaderClock] = useState<HTMLDivElement | null>(null);
  const [pickerRoster, setPickerRoster] = useState<string[]>([]);
  const [clockOffset, setClockOffset] = useState(0);
  const [toolBusy, setToolBusy] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => () => {
    const context = audio.current;
    audio.current = null;
    if (context) void context.close().catch(() => {});
  }, []);
  const playPickerSound = useCallback((landed: boolean) => {
    const context = audio.current;
    if (context?.state !== 'running') return;
    const at = context.currentTime;
    const tone = context.createOscillator();
    const level = context.createGain();
    tone.frequency.value = landed ? 660 : 440;
    level.gain.setValueAtTime(0.035, at);
    level.gain.exponentialRampToValueAtTime(0.001, at + (landed ? 0.24 : 0.075));
    tone.connect(level).connect(context.destination);
    tone.start(at);
    tone.stop(at + (landed ? 0.25 : 0.08));
  }, []);
  const theme = useSyncExternalStore(teacherThemeStore.subscribe, teacherThemeStore.getSnapshot, teacherThemeStore.getServerSnapshot);
  const themeVars = useMemo(() => resolveTeacherThemeCssVars(theme) as CSSProperties, [theme]);
  const dailyTheme = useMemo(() => dailyThemeFromTeacherTheme(theme), [theme]);
  const generation = useRef(0);
  const host = admission?.host ?? session?.teacher_id === userId;
  const nativeActivity = useRoomResource(sessionId, Boolean(admission));
  const changeView = useCallback((nextView: BetaRoomView) => {
    focusStudyStage.current = true;
    setView(nextView);
    setMobileVideoOpen(false);
  }, []);
  const sharedInkController = useBetaDailyStudy(dailyCall, host, session?.teacher_id ?? '', view, changeView);
  const apply = useCallback((snapshot: Snapshot) => {
    if (sessionRef.current && snapshot.session.revision < sessionRef.current.revision) return;
    // Compatibility rooms still open Learn through activity snapshots.
    if (previewMode?.media !== 'daily' && snapshot.session.activity_id && snapshot.session.activity_id !== sessionRef.current?.activity_id) setView('learn');
    if (snapshot.session.revision !== sessionRef.current?.revision) {
      setAnswer(''); setNotice(''); setResponses([]);
    }
    const previous = sessionRef.current;
    const incoming = snapshot.session;
    const keepTools = previous && (incoming.tools_revision ?? -1) < (previous.tools_revision ?? -1);
    const roulette = previous?.roulette?.startsAt === incoming.roulette?.startsAt ? previous?.roulette : incoming.roulette;
    const next = keepTools
      ? { ...incoming, tools_revision: previous.tools_revision, lesson_timer: previous.lesson_timer, roulette: previous.roulette }
      : { ...incoming, roulette };
    if (typeof snapshot.serverNow === 'number') {
      const offset = snapshot.serverNow - Date.now();
      setClockOffset((prior) => Math.abs(prior - offset) > 250 ? offset : prior);
    }
    sessionRef.current = next;
    setSession(next);
    if (snapshot.responses) setResponses(snapshot.responses);
  }, [previewMode?.media]);
  const send = useCallback((action: string, payload: Record<string, unknown> = {}) => betaLiveRequest<Snapshot>({ action, sessionId, ...payload }), [sessionId]);
  useEffect(() => {
    if (!panel) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setPanel(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [panel]);
  const join = async () => {
    try {
      if (customDaily && typeof AudioContext !== 'undefined') {
        audio.current ??= new AudioContext();
        if (audio.current.state !== 'running') void audio.current.resume().catch(() => {});
      }
    } catch { /* Browsers may keep the roulette silent. */ }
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
      if (nativeActivity.room.resource_id) await nativeActivity.select(null);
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
    changeView('learn');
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
  const quickTool = async (command: BetaQuickTool) => {
    const attempt = generation.current;
    setToolBusy(true); setError('');
    try {
      const snapshot = await send('quick_tool', command);
      if (attempt === generation.current) apply(snapshot);
    } catch (e) { if (attempt === generation.current) setError((e as Error).message); }
    finally { setToolBusy(false); }
  };
  const smallButton = `min-h-10 rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50 ${styles.headerAction}`;
  const backHref = host ? '/teacher/beta/live' : '/primary';
  const sessionTitle = session?.title || 'Virtual Classroom';
  const studyEnabled = previewMode?.study ?? process.env.NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT === 'true';
  const studyLayout = view === 'learn' && studyEnabled;
  const customDaily = studyEnabled && (previewMode ? previewMode.media === 'daily' : process.env.NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA === 'true');

  const tools = studyEnabled && host && session?.tools_revision !== undefined
    ? <BetaTools canSpin={customDaily && pickerRoster.length > 0}
        spinEndsAt={session.roulette?.endsAt} offset={clockOffset}
        busy={toolBusy} onCommand={(tool) => {
          if (tool === 'spin') void quickTool({ tool, participants: pickerRoster });
          if (tool === 'show_timer') void quickTool({ tool });
        }} />
    : null;
  const timer = studyEnabled && session?.lesson_timer?.visible
    ? <BetaTimer timer={session.lesson_timer} offset={clockOffset} host={host} busy={toolBusy} onCommand={(command) => void quickTool(command)} />
    : null;

  const roomActions = (close: () => void) => <div className={styles.roomMenu}>
    {host ? <>
      <p className="px-2 py-1 text-xs text-slate-200">{session?.student_count ?? 0}/3 students</p>
      <button type="button" onClick={() => { changeView(view === 'meeting' ? 'learn' : 'meeting'); close(); }}>{view === 'meeting' ? 'Learn' : 'Meeting'}</button>
      {view === 'meeting' ? <button type="button" disabled={busy} onClick={() => { void openActivities(); close(); }}>Choose activity</button> : null}
      <button type="button" onClick={() => { setPanel('responses'); close(); }}>Responses{responses.length ? ` (${responses.length})` : ''}</button>
      <button type="button" aria-label="Copy student invitation" onClick={() => { void copyInvitation(); close(); }}>Copy invitation</button>
      {tools}
    </> : <button type="button" onClick={() => { setPanel('responses'); close(); }}>Answer</button>}
  </div>;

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
        <p className="mt-4 text-sm leading-relaxed text-slate-600">{customDaily ? host ? 'Allow camera access when prompted. Classroom controls are on your own video.' : 'Allow camera access when prompted. Your teacher controls the classroom view.' : 'Join with your usual account. Set up your camera and microphone in the video panel, then switch between Meeting and Learn.'}</p>
        <button disabled={busy} className="mt-6 min-h-11 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50" onClick={() => void join()}>{busy ? 'Joining…' : 'Join / reconnect'}</button>
        {host && session ? <button className="mt-3 block min-h-11 w-full rounded-lg px-3 text-sm font-bold text-red-800 disabled:opacity-50" disabled={busy} onClick={() => void end()}>End session</button> : null}
      </> : <p className="mt-4 text-sm text-slate-600">This classroom has been closed by the teacher.</p>}
      <Link href={backHref} className="mt-5 block text-sm font-semibold text-slate-600 underline">Back to account</Link>
    </section>
  </main>;

  return <ClassroomRoom inkController={sharedInkController} host={host} view={view} compact={customDaily} studyLayout={studyLayout} data-classroom-shell="beta"
    inert={shareFocused || undefined} aria-hidden={shareFocused || undefined} style={themeVars}>
    {feedback}
    {/* This panel stays in the same React position in both views: resizing never rejoins video. */}
    <aside ref={videoStage} aria-label={view === 'meeting' ? 'Meeting video' : 'Class video dock'}
      className={`${classroomVideoShellClass(view === 'meeting' ? 'stage' : 'dock', true, mobileVideoOpen, customDaily)} ${styles.video}`}>
      {!customDaily ? <header className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-2 ${styles.header}`}>
        <div className={`min-w-0 ${styles.identity}`}>
          <span className={styles.brand}><BrandLockup compact markClassName="h-6 w-9 shrink-0" /></span>
          <div className="min-w-0">
            <h1 className={`truncate text-sm font-bold ${styles.title}`}>{sessionTitle}</h1>
            <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--teacher-muted)' }}>{view === 'meeting' ? 'Meeting' : 'Class video'} · {session?.student_count ?? 0}/3 students</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div ref={setHeaderClock} className={styles.mediaDock}>{!customDaily ? timer : null}</div>
          <p role="status" className={styles.connection}>
            <span className={styles.connectionPending}>Connecting video…</span>
            <span className={styles.connectionLive}>Live</span>
            <span className={styles.connectionError}>Video needs attention</span>
          </p>
          <button type="button" className={smallButton} onClick={() => changeView(view === 'meeting' ? 'learn' : 'meeting')}>{view === 'meeting' ? 'Learn' : 'Meeting'}</button>
          {host && view === 'meeting' ? <button type="button" aria-label="Copy student invitation" className={smallButton} onClick={() => void copyInvitation()}>Copy invitation</button> : null}
          {host ? <button type="button" disabled={busy} className={`min-h-10 rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50 ${styles.endAction}`} onClick={() => void end()}>End session</button> : null}
          <button type="button" className={smallButton} onClick={() => void leave()}>Leave classroom</button>
          {view === 'learn' && mobileVideoOpen ? <button type="button" className={`${smallButton} sm:hidden`} onClick={() => setMobileVideoOpen(false)}>Hide video</button> : null}
        </div>
      </header> : null}
      {customDaily ? <DailyStudyMedia key={admission.token} className={styles.media} roomUrl={admission.roomUrl} token={admission.token}
        host={host} teacherId={admission.session.teacher_id} study={studyLayout} dock={teacherMediaDock}
        trayHeader={<ClassroomRoomHeader title={sessionTitle} onLeave={() => void leave()}>
          <div ref={setHeaderClock} className={styles.mediaDock} />
          {host ? <button type="button" disabled={busy} className={styles.endAction} onClick={() => void end()}>End session</button> : null}
        </ClassroomRoomHeader>}
        roomActions={roomActions}
        sharedInkController={sharedInkController} onCall={setDailyCall} onShareFocus={setShareFocused} onLeave={() => void leave()}
        roulette={session?.roulette} clockOffset={clockOffset} timer={timer} headerClock={headerClock}
        onPickerRoster={host ? setPickerRoster : undefined} onPickerSound={playPickerSound} onReconnect={() => void join()} />
        : <BetaLiveMedia className={styles.media} frameClassName={styles.frame} study={studyLayout} key={admission.token} roomUrl={admission.roomUrl} token={admission.token} theme={dailyTheme} onReconnect={() => void join()} />}
      {studyEnabled && !customDaily && host && view === 'meeting' ? <nav aria-label="Meeting teaching actions"
        className="flex shrink-0 items-center justify-center gap-2 border-t border-slate-300 bg-slate-50 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button type="button" disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
          onClick={() => void openActivities()}><BookOpen size={17} aria-hidden="true" />Open activity</button>
        {tools}
      </nav> : null}
    </aside>

    <div className={`${view === 'meeting' ? 'hidden' : 'flex'} relative min-h-0 min-w-0 flex-1 flex-col ${styles.body}`}>
      <main className={`flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden p-3 pb-24 sm:p-4 sm:pb-24 ${styles.stage}`}>
        {timer && view === 'learn' && !mobileVideoOpen ? <div className="flex shrink-0 justify-end sm:hidden">{timer}</div> : null}
        <section aria-label="Teaching controls" className={`flex shrink-0 flex-wrap items-center justify-between gap-2 ${styles.teaching}`}>
          <div className={`inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm ${styles.sectionLabel}`}>
            <span className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-bold text-white">Activities</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {host ? <ClassroomActivityTrigger disabled={busy} className={styles.chooseActivity} onClick={() => void openActivities()} /> : null}
            {view === 'learn' ? tools : null}
            {host && session?.activity_id && !nativeActivity.room.resource_id ? <>
              <button type="button" aria-label="Previous" title="Previous page" disabled={busy || session.screen_index <= 0} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 disabled:opacity-40" onClick={() => void present(session.activity_id, session.screen_index - 1)}><ChevronLeft className="h-4 w-4" /></button>
              <span className="text-xs font-semibold text-slate-600">{length ? `${session.screen_index + 1} / ${length}` : ''}</span>
              <button type="button" aria-label="Next" title="Next page" disabled={busy || session.screen_index + 1 >= length} className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 disabled:opacity-40" onClick={() => void present(session.activity_id, session.screen_index + 1)}><ChevronRight className="h-4 w-4" /></button>
            </> : null}
          </div>
        </section>
        <section ref={activityStage} tabIndex={-1} aria-label="Shared learning activity" className={`relative flex min-h-0 flex-1 flex-col overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm ${styles.activity}`}>
          <RoomResourceStage id={nativeActivity.room.resource_id} roomId={sessionId} host={host} slideIndex={nativeActivity.room.slide_index} slideId={nativeActivity.room.slide_id} slideContentRevision={nativeActivity.room.slide_content_revision}
            onSlide={(index, targetId) => nativeActivity.slide(nativeActivity.room.resource_id!, index, targetId)} onClose={async () => { await nativeActivity.select(null); await openActivities(); }}>
            {session?.activity_id ? <Activity key={session.activity_id} session={session} onLength={setLength} /> : customDaily ? <ClassroomLearnBoard controller={sharedInkController} host={host} /> : <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <BookOpen className="h-10 w-10 text-teal-700" aria-hidden />
            <h2 className="text-xl font-bold text-slate-900">Ready to learn</h2>
            <p className="max-w-sm text-sm text-slate-600">{host ? 'Choose an activity from My activities, or switch to Meeting to share your screen.' : 'Your teacher will open an activity here. Your video call stays connected.'}</p>
            {host ? <button type="button" className={`min-h-11 rounded-lg bg-teal-800 px-4 text-sm font-bold text-white ${styles.emptyPicker}`} onClick={() => void openActivities()}>Open My activities</button> : null}
          </div>}
          </RoomResourceStage>
        </section>
      </main>
      <div className={`pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-3 ${styles.controls}`}>
        <nav aria-label="Classroom controls" className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur">
          {customDaily && host ? <div ref={setTeacherMediaDock} className={styles.mediaDock} /> : null}
          {!customDaily ? <>
          {host ? <h2 className={styles.dockTitle}>Teacher tools</h2> : null}
          {host ? <div className={styles.duplicatePicker}><ClassroomControlButton label="Activities" active={panel === 'activities'} onClick={() => void openActivities()} /></div> : <ClassroomControlButton label="Lesson" active={!panel} onClick={() => setPanel(null)} />}
          <ClassroomControlButton label={host ? 'Responses' : 'Answer'} active={panel === 'responses'} badge={host && responses.length ? String(responses.length) : null} onClick={() => setPanel('responses')} />
          {host ? <button type="button" aria-label="Copy student invitation" className="min-w-[4.5rem] rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100" onClick={() => void copyInvitation()}>Copy invitation</button> : null}
          </> : null}
        </nav>
      </div>
    </div>
    {!customDaily && view === 'learn' && !mobileVideoOpen ? <button type="button" className="fixed bottom-20 right-3 z-40 min-h-11 rounded-full border border-slate-300 bg-white px-4 text-xs font-bold text-slate-800 shadow-md sm:hidden" onClick={() => setMobileVideoOpen(true)}>Video</button> : null}

    {panel === 'activities' && host ? <ClassroomActivityChooser roomId={sessionId} disabled={busy}
      onClose={() => setPanel(null)} whiteboardLabel={customDaily ? "Whiteboard" : "Blank classroom"}
      onWhiteboard={() => { void present(null).then(ok => { if (ok) showStudyActivity(); }); }}
      onSelectResource={async id => {
        if (!(await present(null))) throw new Error('Could not switch activities. Please retry.');
        await nativeActivity.select(id); showStudyActivity();
      }}>
      <p className="mb-3 text-sm text-slate-600">Or choose a saved lesson activity. Students follow the page you present.</p>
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
    </ClassroomActivityChooser> : null}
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
  </ClassroomRoom>;
}
