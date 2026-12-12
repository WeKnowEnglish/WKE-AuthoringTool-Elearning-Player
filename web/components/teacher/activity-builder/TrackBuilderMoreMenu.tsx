"use client";

import { useEffect, useId, useRef, useState } from "react";

export type TrackBuilderMoreMenuItem = {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
  title?: string;
  onSelect: () => void;
};

/**
 * Accessible "More" dropdown for secondary Track Builder actions.
 * Closes on Escape (focus returns to the trigger), outside click, or after choosing an item.
 */
export function TrackBuilderMoreMenu({
  items,
  label = "More",
  disabled = false,
}: {
  items: readonly TrackBuilderMoreMenuItem[];
  label?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (target && rootRef.current && !rootRef.current.contains(target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    menuRef.current
      ?.querySelector<HTMLButtonElement>("[role=menuitem]:not([disabled])")
      ?.focus();
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const moveFocus = (delta: number) => {
    const nodes = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not([disabled])") ?? [],
    );
    if (nodes.length === 0) return;
    const index = nodes.indexOf(document.activeElement as HTMLButtonElement);
    nodes[(index + delta + nodes.length) % nodes.length]?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        className="ltc-btn inline-flex min-h-[36px] items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-40"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <span aria-hidden>▾</span>
      </button>
      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          className="ltc-panel absolute right-0 z-40 mt-1 w-72 rounded-lg border p-1 shadow-lg"
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              moveFocus(1);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              moveFocus(-1);
            }
          }}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              title={item.title}
              className="flex min-h-[36px] w-full flex-col items-start rounded-md px-3 py-2 text-left hover:bg-black/[0.05] focus:bg-black/[0.05] focus:outline-none disabled:opacity-40"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              <span className="text-sm font-medium ltc-fg">{item.label}</span>
              {item.description ? (
                <span className="mt-0.5 text-xs ltc-muted">{item.description}</span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
