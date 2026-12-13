import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isTeacherBeta } from '@/lib/auth/roles';
import { StartBetaLive } from '@/components/beta-live/StartBetaLive';
export default async function BetaLivePage() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!isTeacherBeta(user)) redirect('/teacher/classes');
  return <div className="mx-auto max-w-4xl space-y-5 p-5">
    <header><p className="text-sm font-semibold text-teal-800">We Know English · Teacher beta</p>
      <h1 className="text-2xl font-bold">Live teaching</h1></header>
    <StartBetaLive />
  </div>;
}
