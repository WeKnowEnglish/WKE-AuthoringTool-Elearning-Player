"use client";
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { reserveTeacherClassroomWindow } from '@/lib/virtual-classroom/teacher-window';
const subscribe = () => () => {};
const inClassroomWindow = () => window.name.startsWith('wke-classroom-');

/** Teacher routes gate media mounting, so a direct/bookmarked link cannot join
 * in the desk tab and a pop-out at the same time. Student routes never use it. */
export function TeacherClassroomWindowGate({ children, returnHref = '/teacher/classes' }: { children: ReactNode; returnHref?: string }) {
  const popped = useSyncExternalStore(subscribe, inClassroomWindow, () => false);
  const [inline, setInline] = useState(false);
  const [opened, setOpened] = useState(false);
  if (popped || inline) return children;
  return <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-6">
    <section className="max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <h1 className="text-xl font-bold">Your classroom, in its own window</h1>
      <p className="text-sm text-slate-600">Keep your teaching desk and other tabs available while you teach.</p>
      <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-teal-800 px-4 font-semibold text-white"
        onClick={() => { const room = reserveTeacherClassroomWindow(window.location.pathname);
          setOpened(room.open(window.location.pathname + window.location.search, () => setInline(true))); }}><ExternalLink size={17} />{opened ? 'Focus classroom window' : 'Open classroom window'}</button>
      {opened ? <p role="status" className="text-sm">Your classroom is open. You can keep working here.</p> : <button type="button" className="block w-full text-sm underline" onClick={() => setInline(true)}>Use this tab instead</button>}
      <a className="block text-sm font-semibold text-teal-800 underline" href={returnHref}>Back to teaching desk</a>
    </section>
  </main>;
}
