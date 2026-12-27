"use client";

import type { ReactNode } from "react";
import { BookOpen, PenLine } from "lucide-react";
import { ResourcePicker } from "@/components/classroom-resources/ResourcePicker";
import { ClassroomPanel } from "./ClassroomControls";

/** One activity entry point and visual treatment for every room. The room
 * controller supplies its own permitted activities and authorizes commands. */
export function ClassroomActivityTrigger({ onClick, disabled, className = "" }: {
  onClick: () => void; disabled?: boolean; className?: string;
}) {
  return <button type="button" aria-haspopup="dialog" disabled={disabled}
    className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-700 ${className}`}
    onClick={onClick}><BookOpen size={16} aria-hidden="true" />Choose activity</button>;
}

export function ClassroomActivityChooser({ roomId, disabled = false, onClose, onSelectResource, onWhiteboard, whiteboardLabel = "Whiteboard", children, moreTools }: {
  roomId: string; disabled?: boolean; onClose: () => void;
  onSelectResource: (id: string) => Promise<void>;
  onWhiteboard: () => void; whiteboardLabel?: string;
  children?: ReactNode; moreTools?: ReactNode;
}) {
  return <ClassroomPanel title="Choose activity" onClose={onClose} manageFocus>
    <div className="space-y-4" data-classroom-activity-chooser>
      <button type="button" disabled={disabled} onClick={onWhiteboard}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">
        <PenLine size={18} aria-hidden="true" />{whiteboardLabel}
      </button>
      <ResourcePicker roomId={roomId} disabled={disabled} onSelect={onSelectResource} />
      {children ? <section className="space-y-2 border-t border-slate-200 pt-3" aria-label="Saved learning activities">{children}</section> : null}
      {moreTools ? <details className="rounded-xl border border-slate-200 p-3">
        <summary className="cursor-pointer text-sm font-semibold text-slate-800">More teaching tools</summary>
        <div className="mt-3 space-y-2">{moreTools}</div>
      </details> : null}
    </div>
  </ClassroomPanel>;
}
