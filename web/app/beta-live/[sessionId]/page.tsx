import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { BetaLiveClassroom } from '@/components/beta-live/BetaLiveClassroom';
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
  return <BetaLiveClassroom sessionId={sessionId} invitation={invitation} userId={user.id} />;
}
