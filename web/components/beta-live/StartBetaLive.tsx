'use client';
import { useState } from 'react';
import { TeacherPanel } from '@/components/teacher/workspace/TeacherWorkspaceUI';
import styles from '@/components/teacher/workspace/TeacherWorkspace.module.css';
import { useRouter } from 'next/navigation';
import { betaLiveRequest } from './api';
import type { BetaLiveSession } from '@/lib/beta-live/types';
export function StartBetaLive({ classId, classes = [], compact = false }: {
  compact?: boolean; classId?: string; classes?: { id: string; title: string }[];
} = {}) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = useState(classId ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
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
    <button className={styles.primaryAction} disabled={busy} onClick={async () => {
      setBusy(true); setError('');
      try {
        const { session } = await betaLiveRequest<{ session: BetaLiveSession }>({ action: 'create', ...(selectedClassId ? { classId: selectedClassId } : {}) });
        router.push(`/beta-live/${session.id}`);
      } catch (e) { setError((e as Error).message); setBusy(false); }
    }}>{busy ? 'Opening…' : compact ? 'Go live' : selectedClassId ? 'Start or resume video lesson' : 'Start or resume live session'}</button>
    {error && <p role="alert" className="mt-3 text-red-800">{error}</p>}
  </TeacherPanel>;
}
