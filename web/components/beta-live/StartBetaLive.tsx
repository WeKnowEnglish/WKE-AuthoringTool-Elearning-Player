'use client';
import { useRef, useState } from 'react';
import { TeacherPanel } from '@/components/teacher/workspace/TeacherWorkspaceUI';
import styles from '@/components/teacher/workspace/TeacherWorkspace.module.css';
import hubStyles from '@/components/teacher/class-hub/ClassHub.module.css';
import { useRouter } from 'next/navigation';
import { betaLiveRequest } from './api';
import type { BetaLiveSession } from '@/lib/beta-live/types';
import { reserveTeacherClassroomWindow } from '@/lib/virtual-classroom/teacher-window';
export function StartBetaLive({ classId, classes = [], compact = false }: {
  compact?: boolean; classId?: string; classes?: { id: string; title: string }[];
} = {}) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = useState(classId ?? '');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(false);
  return <TeacherPanel className={compact ? "!border-0 !bg-transparent !p-0 !shadow-none" : ""}>
    <h2 hidden={compact} className="text-lg font-bold">{selectedClassId ? 'Video lesson' : 'Teach a small group for free'}</h2>
    <p hidden={compact} className="my-3 text-sm">{selectedClassId ? 'Enrolled students can join from their class page. Up to three students can join.' : 'One teacher and up to three students. Start a session, share its invitation, then choose an activity or share your screen. Students use their usual accounts.'}</p>
    {!classId && classes.length ? <label className="mb-4 block text-sm font-semibold">Class
      <select value={selectedClassId} disabled={busy} onChange={(event) => setSelectedClassId(event.target.value)}
        className="mt-2 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal">
        <option value="">General session</option>
        {classes.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.title}</option>)}
      </select>
    </label> : null}
    <button type="button" className={compact ? hubStyles.launchPrimary : styles.primaryAction} disabled={busy} onClick={async () => {
      if (busyRef.current) return;
      busyRef.current = true;
      const roomWindow = reserveTeacherClassroomWindow(selectedClassId || 'beta-general');
      setBusy(true); setError(''); setOpened(false);
      try {
        const { session } = await betaLiveRequest<{ session: BetaLiveSession }>({ action: 'create', ...(selectedClassId ? { classId: selectedClassId } : {}) });
        setOpened(roomWindow.open(`/beta-live/${session.id}`, href => router.push(href)));
      } catch (e) { roomWindow.cancel(); setError((e as Error).message); }
      finally { busyRef.current = false; setBusy(false); }
    }}>{busy ? 'Opening…' : compact ? 'Start or resume class' : selectedClassId ? 'Start or resume video lesson' : 'Start or resume live session'}</button>
    {error && <p role="alert" className={`mt-3 ${compact ? hubStyles.errorText : "text-red-800"}`}>{error}</p>}
    {opened ? <p role="status" className={`mt-2 text-sm ${compact ? hubStyles.successText : ""}`}>Classroom opened in its own window. Keep working here.</p> : null}
  </TeacherPanel>;
}
