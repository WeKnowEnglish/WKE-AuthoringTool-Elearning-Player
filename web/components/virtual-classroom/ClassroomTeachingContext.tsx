"use client";
import { createContext, useContext, useState, type ReactNode } from 'react';
import { useClassroomInk } from '@/lib/virtual-classroom/client/use-classroom-ink';
import { PenLine, Pencil } from 'lucide-react';

export type ClassroomInkController = Pick<ReturnType<typeof useClassroomInk>, 'ink' | 'send' | 'error'>;
type Teaching = { host: boolean; view: 'meeting' | 'learn'; available: boolean; controller: ClassroomInkController; drawing: boolean; setDrawing: (enabled: boolean) => void;
  toolsTarget: HTMLDivElement | null; setToolsTarget: (target: HTMLDivElement | null) => void };
const Context = createContext<Teaching | null>(null);
export const useClassroomTeaching = () => useContext(Context);

/** One permission/ink controller for board, slides and the Daily share. No media ownership. */
export function ClassroomTeachingProvider({ host, view = 'learn', sessionId, controller, children }: {
  host: boolean; view?: 'meeting' | 'learn'; sessionId?: string; controller?: ClassroomInkController; children: ReactNode;
}) {
  const persisted = useClassroomInk(controller ? undefined : sessionId, Boolean(sessionId));
  const [drawing, setDrawing] = useState(false);
  const [toolsTarget, setToolsTarget] = useState<HTMLDivElement | null>(null);
  return <Context.Provider value={{ host, view, available: Boolean(controller || sessionId), controller: controller ?? persisted, drawing, setDrawing, toolsTarget, setToolsTarget }}>{children}</Context.Provider>;
}

export function TeacherWritingControls() {
  const teaching = useClassroomTeaching();
  const [busy, setBusy] = useState(false);
  if (!teaching?.host || !teaching.available) return null;
  const { ink, send, error } = teaching.controller;
  return <section className="space-y-1" aria-label="Writing controls">
    <div className="grid grid-cols-2 gap-1">
      <button type="button" disabled={!ink} aria-label="Teacher pen" aria-pressed={teaching.drawing}
        className="flex min-h-9 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs aria-pressed:bg-teal-100 disabled:opacity-40"
        title={teaching.drawing ? 'Turn teacher pen off' : 'Turn teacher pen on'}
        onClick={() => teaching.setDrawing(!teaching.drawing)}><PenLine size={15} />Teacher</button>
      <button type="button" disabled={!ink || busy} aria-label="Student pens" aria-pressed={ink?.studentPens ?? false}
        className="flex min-h-9 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs aria-pressed:bg-teal-100 disabled:opacity-40"
        title={ink?.studentPens ? 'Turn student pens off' : 'Turn student pens on'}
        onClick={() => { if (!ink) return; setBusy(true); void send({ action: 'student_pens', enabled: !ink.studentPens }).finally(() => setBusy(false)); }}><Pencil size={15} />Student</button>
    </div>
    {error ? <p role="status" className="text-xs text-red-800">{error}</p> : null}
  </section>;
}
