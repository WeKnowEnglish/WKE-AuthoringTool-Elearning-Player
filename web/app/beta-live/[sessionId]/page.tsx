import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { BetaLiveClassroom } from '@/components/beta-live/BetaLiveClassroom';
import { resolveBetaPreviewMode } from "@/lib/beta-live/preview-mode";
import type { BetaLiveSession } from '@/lib/beta-live/types';
import { TeacherClassroomWindowGate } from '@/components/teacher/TeacherClassroomWindowGate';
export const dynamic = 'force-dynamic';
export default async function BetaLiveRoomPage({ params, searchParams }: {
  params: Promise<{ sessionId: string }>; searchParams: Promise<{ invite?: string }>;
}) {
  const { sessionId } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(sessionId)) notFound();
  const { invite } = await searchParams;
  const invitation = typeof invite === 'string' ? invite : '';
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) {
    const next = `/beta-live/${sessionId}${invitation ? `?invite=${encodeURIComponent(invitation)}` : ''}`;
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  // RLS exposes this only to the owner or an admitted student. Loading the owner's
  // session before media admission keeps End session available after a device outage.
  const { data: initialSession } = await db.from('beta_live_sessions').select('*').eq('id',sessionId).maybeSingle();
  const previewMode = resolveBetaPreviewMode({
    origin: process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_ORIGIN,
    allowProduction: true,
    study: process.env.NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT,
    media: process.env.NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA,
  });
  const room = <BetaLiveClassroom sessionId={sessionId} invitation={invitation} userId={user.id}
    initialSession={initialSession as BetaLiveSession | null} previewMode={previewMode} />;
  return initialSession?.teacher_id === user.id
    ? <TeacherClassroomWindowGate returnHref="/teacher/beta/live">{room}</TeacherClassroomWindowGate> : room;
}
