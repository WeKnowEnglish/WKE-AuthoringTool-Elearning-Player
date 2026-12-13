'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { spacePackToLessonScreens, type SpacePlayPackView } from '@/lib/teacher-space/pack-to-screens';
import type { StudioActivityFormat } from '@/lib/studio-activities/types';
import type { BetaLiveSession } from '@/lib/beta-live/types';
import { betaLiveRequest } from './api';
const LessonPlayer = dynamic(() => import('@/components/lesson/LessonPlayer').then(m => m.LessonPlayer), {
  ssr: false,
  loading: () => <p role="status" className="p-6 text-sm text-slate-600">Opening activity…</p>,
});
export function BetaLiveActivity({ session, onLength }: { session: BetaLiveSession; onLength: (n: number) => void }) {
  const [view, setView] = useState<SpacePlayPackView | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    if (!session.activity_id) return;
    void betaLiveRequest<{ activity: { id: string; format: StudioActivityFormat; pack: unknown } }>({ action: 'content', sessionId: session.id })
      .then(({ activity }) => {
        if (cancelled) return;
        const result = spacePackToLessonScreens(activity.format, activity.pack, activity.id);
        setView(result); onLength(result.screens.length);
      }).catch(e => { if (!cancelled) setError((e as Error).message); });
    return () => { cancelled = true; };
  }, [session.id, session.activity_id, onLength]);
  if (!session.activity_id) return <p className="p-8 text-center text-slate-700">Ready to learn. Your teacher can choose an activity or share their screen.</p>;
  if (error) return <p role="alert" className="p-6 text-amber-900">{error}</p>;
  if (!view) return <p className="p-6">Loading activity…</p>;
  const screen = view.screens[session.screen_index];
  if (!screen) return <p className="p-6">Waiting for your teacher to choose a page.</p>;
  return <div className="flex min-h-0 flex-1 flex-col"><LessonPlayer key={`${view.lessonId}-${session.revision}`} lessonId={view.lessonId} lessonTitle={view.lessonTitle}
    screens={[screen]} mode="preview" previewAudience="published" immersiveLayout /></div>;
}
