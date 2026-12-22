'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { betaLiveRequest } from './api';
import type { BetaLiveSession } from '@/lib/beta-live/types';
export function StartBetaLive({ classId, classes = [] }: {
  classId?: string; classes?: { id: string; title: string }[];
} = {}) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = useState(classId ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <section className="rounded-xl border bg-white p-5">
    <h2 className="text-lg font-bold">{selectedClassId ? 'Video lesson' : 'Teach a small group for free'}</h2>
    <p className="my-3 text-sm">{selectedClassId ? 'Enrolled students can join from their class page. Up to three students can join.' : 'One teacher and up to three students. Start a session, share its invitation, then choose an activity or share your screen. Students use their usual accounts.'}</p>
    {!classId && classes.length ? <label className="mb-4 block text-sm font-semibold">Class
      <select value={selectedClassId} disabled={busy} onChange={(event) => setSelectedClassId(event.target.value)}
        className="mt-2 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal">
        <option value="">General session</option>
        {classes.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.title}</option>)}
      </select>
    </label> : null}
    <button className="rounded-full bg-teal-800 px-5 py-2 font-semibold text-white disabled:opacity-50" disabled={busy} onClick={async () => {
      setBusy(true); setError('');
      try {
        const { session } = await betaLiveRequest<{ session: BetaLiveSession }>({ action: 'create', ...(selectedClassId ? { classId: selectedClassId } : {}) });
        router.push(`/beta-live/${session.id}`);
      } catch (e) { setError((e as Error).message); setBusy(false); }
    }}>{busy ? 'Opening…' : selectedClassId ? 'Start or resume video lesson' : 'Start or resume live session'}</button>
    {error && <p role="alert" className="mt-3 text-red-800">{error}</p>}
  </section>;
}
