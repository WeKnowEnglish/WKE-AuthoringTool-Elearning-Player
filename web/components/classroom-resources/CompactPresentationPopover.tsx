'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePresentationTheme } from './usePresentationTheme';

type Props = {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled?: boolean;
  trigger: ReactNode;
  triggerClassName: string;
  width?: number;
  children: ReactNode;
};

/** Nonmodal anchored panel. Portal placement keeps tools visible above live-room
 * overflow containers as well as the standalone prep workspace. Escape returns
 * focus to the trigger; outside clicks close without hijacking pointer focus. */
export function CompactPresentationPopover({ label, open, onOpenChange, disabled, trigger, triggerClassName, width = 310, children }: Props) {
  const { selection, vars } = usePresentationTheme();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [position, setPosition] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const changed = useRef(onOpenChange);
  useLayoutEffect(() => { changed.current = onOpenChange; }, [onOpenChange]);
  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const place = () => {
      const rect = triggerRef.current!.getBoundingClientRect();
      const panelWidth = Math.min(width, Math.max(1, window.innerWidth - 16));
      const below = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const height = panelRef.current?.scrollHeight ?? 180;
      const upwards = below < Math.min(height, 200) && above > below;
      const maxHeight = Math.max(48, upwards ? above : below);
      setPosition({
        left: Math.max(8, Math.min(window.innerWidth - panelWidth - 8, rect.right - panelWidth)),
        top: upwards ? Math.max(8, rect.top - Math.min(height, maxHeight) - 6) : rect.bottom + 6,
        width: panelWidth,
        maxHeight,
      });
    };
    place();
    window.addEventListener('resize', place);
    // A classroom video tray can change layout without a window resize.
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
    if (triggerRef.current) observer?.observe(triggerRef.current);
    if (panelRef.current) observer?.observe(panelRef.current);
    return () => { window.removeEventListener('resize', place); observer?.disconnect(); };
  }, [open, width]);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && (triggerRef.current?.contains(target) || panelRef.current?.contains(target))) return;
      changed.current(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      changed.current(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', escape, true);
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('keydown', escape, true); };
  }, [open]);
  const shouldFocus = useRef(false);
  useEffect(() => {
    if (!open || !position || !shouldFocus.current) return;
    shouldFocus.current = false;
    panelRef.current?.querySelector<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]')?.focus();
  }, [open, position]);
  return <>
    <button ref={triggerRef} type="button" className={triggerClassName} aria-label={label} aria-haspopup="dialog" aria-controls={open ? panelId : undefined} aria-expanded={open}
      disabled={disabled} onClick={() => { if (!open) shouldFocus.current = true; onOpenChange(!open); }}>{trigger}</button>
    {open && typeof document !== 'undefined' ? createPortal(
      <div ref={panelRef} id={panelId} role="dialog" aria-label={label} className="presentation-popover fixed z-[180] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl" data-presentation-chrome data-presentation-mode={selection.mode} data-presentation-tint={selection.tint}
        onBlur={event=>{const next=event.relatedTarget as Node | null;if(next && !panelRef.current?.contains(next) && !triggerRef.current?.contains(next)) changed.current(false);}}
        style={{...vars,...(position ?? { visibility: 'hidden', top: 0, left: 0, width, maxHeight: 320 })}}>
        {children}
      </div>, document.body) : null}
  </>;
}
