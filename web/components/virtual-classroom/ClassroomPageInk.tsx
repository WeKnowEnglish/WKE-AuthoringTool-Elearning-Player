"use client";
import { useEffect, useState } from 'react';
import { Eraser } from 'lucide-react';
import { useClassroomTeaching } from './ClassroomTeachingContext';
import { ClassroomInkCanvas } from './ClassroomInkCanvas';
import type { InkStroke } from '@/lib/virtual-classroom/ink';

export function InkColors({ value, onChange }: { value: InkStroke['color']; onChange: (color: InkStroke['color']) => void }) {
  return <>{(['navy','red','teal'] as const).map(color => <button key={color} type="button" aria-label={`${color} ink`} title={`${color} ink`} aria-pressed={value === color}
    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white aria-pressed:ring-2 aria-pressed:ring-sky-600" onClick={() => onChange(color)}>
    <span className="h-3 w-3 rounded-full" style={{ background: { navy: '#1e2857', red: '#dd3155', teal: '#287b75' }[color] }} /></button>)}</>;
}

/** Normalized ink is separate from slide content; learners never mutate the deck. */
export function ClassroomPageInk({ pageKey, hidden = false }: { pageKey: string; hidden?: boolean }) {
  const teaching = useClassroomTeaching();
  const [color, setColor] = useState<InkStroke['color']>('navy');
  const controller = teaching?.controller;
  const page = controller?.ink?.pages?.[pageKey];
  const host = teaching?.host === true;
  const enabled = host ? teaching?.drawing === true : controller?.ink?.studentPens === true;
  const needsPage = Boolean(controller?.ink && (teaching?.drawing || controller.ink.studentPens));
  const send = controller?.send;
  useEffect(() => {
    if (host && needsPage && !page && send) void send({ action: 'open_page', key: pageKey, id: crypto.randomUUID() });
  }, [host, needsPage, page, pageKey, send]);
  if (!teaching || hidden || !page) return null;
  return <div className="pointer-events-none absolute inset-0 z-[1500]" data-classroom-page-ink>
    <ClassroomInkCanvas key={page.id} overlay label="Slide drawing area" surface={page} color={color} drawing={enabled}
      onStroke={stroke => controller!.send({ action: 'stroke', surface: 'page', pageKey, surfaceId: page.id, stroke })} />
    {enabled ? <div role="toolbar" aria-label="Drawing colors" className="pointer-events-auto absolute bottom-1 left-1 flex gap-1 rounded-lg bg-white/95 p-1 shadow-sm">
      <InkColors value={color} onChange={setColor} />
      {host ? <button type="button" aria-label="Clear this slide's ink" title="Clear this slide's ink" className="h-7 w-7 rounded-md border bg-white"
        onClick={() => void controller!.send({ action: 'clear_page', key: pageKey, previousId: page.id, id: crypto.randomUUID() })}><Eraser size={15} className="mx-auto" /></button> : null}
    </div> : null}
  </div>;
}
