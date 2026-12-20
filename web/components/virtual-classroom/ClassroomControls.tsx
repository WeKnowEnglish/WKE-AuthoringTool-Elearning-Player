"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function ClassroomControlButton({ label, active, badge, onClick }: {
  label: string; active: boolean; badge?: string | null; onClick: () => void;
}) {
  return <button type="button" aria-pressed={active} onClick={onClick}
    className={`relative min-w-[4.5rem] rounded-xl px-3 py-2 text-xs font-bold transition ${active ? "bg-slate-900 text-white shadow-sm" : "text-slate-700 hover:bg-slate-100"}`}>
    {label}
    {badge ? <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white">{badge}</span> : null}
  </button>;
}

export function ClassroomPanel({ title, onClose, onBack, children, manageFocus = false }: {
  title: string; onClose: () => void; onBack?: () => void; children: ReactNode;
  manageFocus?: boolean;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!manageFocus || !dialog) return;
    const previous = document.activeElement;
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]",
    ));
    controls()[0]?.focus();
    const onTab = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusable = controls();
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey ? document.activeElement !== first : document.activeElement !== last) return;
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    };
    dialog.addEventListener("keydown", onTab);
    return () => {
      dialog.removeEventListener("keydown", onTab);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [manageFocus]);

  return <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40 p-3 sm:items-center" role="presentation" onClick={onClose}>
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={title}
      className="flex max-h-[min(85dvh,40rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      onClick={e => e.stopPropagation()}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          {onBack ? <button type="button" className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100" onClick={onBack}>← Tools</button> : null}
          <p className="truncate text-sm font-bold text-slate-900">{title}</p>
        </div>
        <button type="button" className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100" onClick={onClose}>Close</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">{children}</div>
    </div>
  </div>;
}
