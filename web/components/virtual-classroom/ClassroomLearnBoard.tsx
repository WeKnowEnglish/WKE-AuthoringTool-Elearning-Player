"use client";

import { Eraser, Pencil } from "lucide-react";
import { useState } from "react";
import { ClassroomInkCanvas } from "./ClassroomInkCanvas";
import type { InkStroke } from "@/lib/virtual-classroom/ink";
import type { useClassroomInk } from "@/lib/virtual-classroom/client/use-classroom-ink";
import { useClassroomTeaching } from './ClassroomTeachingContext';
import { InkColors } from './ClassroomPageInk';

const colors = ["navy", "red", "teal"] as const;

export function ClassroomLearnBoard({ controller, host }: { controller: Pick<ReturnType<typeof useClassroomInk>, 'ink' | 'send' | 'error'>; host: boolean }) {
  const [color, setColor] = useState<InkStroke["color"]>("navy");
  const teaching = useClassroomTeaching();
  const { ink, send, error } = controller;

  return (
    <section aria-label="Shared whiteboard" className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="order-last flex shrink-0 flex-wrap items-center justify-center gap-2 border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800" aria-label="Whiteboard controls">
        <strong className="sr-only">Class whiteboard</strong>
        {!teaching && host && ink ? <>
          <button className="rounded border border-slate-200 px-2 py-1" type="button"
            aria-pressed={ink.studentPens} onClick={() => void send({ action: "student_pens", enabled: !ink.studentPens })}>
            <Pencil size={14} aria-hidden="true" className="mr-1 inline" />Student pens
          </button>
          <button className="rounded border border-slate-200 px-2 py-1" type="button" aria-label="Clear whiteboard"
            onClick={() => void send({ action: "clear_board", id: crypto.randomUUID(), previousId: ink.board.id })}>
            <Eraser size={16} aria-hidden="true" />
          </button>
        </> : null}
        {!teaching && ink && (host || ink.studentPens) && colors.map((choice) => (
          <button key={choice} className="rounded border border-slate-200 px-2 py-1 aria-pressed:bg-slate-200"
            type="button" aria-pressed={color === choice} onClick={() => setColor(choice)}>{choice}</button>
        ))}
        {teaching && ink && (host ? teaching.drawing : ink.studentPens) ? <>
          <InkColors value={color} onChange={setColor} />
          {host ? <button type="button" aria-label="Clear whiteboard" title="Clear whiteboard" className="h-7 w-7 rounded border bg-white"
            onClick={() => void send({ action: 'clear_board', id: crypto.randomUUID(), previousId: ink.board.id })}><Eraser size={15} className="mx-auto" /></button> : null}
        </> : null}
        {ink && !host && !ink.studentPens ? <span>Your pen is off</span> : null}
      </div>
      {error ? <p role="status" className="px-3 py-1 text-xs text-red-700">{error}</p> : null}
      <div className="relative min-h-0 flex-1 bg-slate-50">
        <ClassroomInkCanvas key={ink?.board.id ?? "loading"} label="Whiteboard drawing area" color={color}
          surface={ink?.board ?? null} drawing={Boolean(ink && (host ? teaching ? teaching.drawing : true : ink.studentPens))}
          onStroke={(stroke) => ink ? send({ action: "stroke", surface: "board", surfaceId: ink.board.id, stroke }) : Promise.resolve(false)} />
      </div>
    </section>
  );
}
