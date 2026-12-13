"use client";

import { useCallback, useEffect, useReducer, useRef, type ReactNode } from "react";
import { CircleCheck, Info, X } from "lucide-react";
import {
  INITIAL_ACTION_TOAST_STATE,
  actionToastDurationMs,
  actionToastReducer,
  type ActionToastItem,
  type ActionToastTone,
} from "@/lib/teacher-ui/action-feedback-state";

const toneClasses: Record<ActionToastTone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-950",
  info: "border-sky-200 bg-sky-50 text-sky-950",
  error: "border-rose-200 bg-rose-50 text-rose-950",
};

export function ActionToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: readonly ActionToastItem[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4 sm:items-end"
      aria-live="polite"
      role="status"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.tone === "error" ? "alert" : undefined}
          data-tone={toast.tone}
          className={"pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold shadow-lg " + toneClasses[toast.tone]}
        >
          {toast.tone === "success" ? (
            <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          )}
          <span className="min-w-0 flex-1">{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(toast.id)}
            className="-m-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}

/**
 * Lightweight, non-blocking toasts: `showToast("Word list saved")`.
 * Render `viewport` once in the component tree.
 */
export function useActionToast(): {
  toasts: readonly ActionToastItem[];
  showToast: (message: string, tone?: ActionToastTone) => void;
  dismissToast: (id: number) => void;
  viewport: ReactNode;
} {
  const [state, dispatch] = useReducer(actionToastReducer, INITIAL_ACTION_TOAST_STATE);
  const timersRef = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) clearTimeout(timer);
    timersRef.current.delete(id);
    dispatch({ type: "dismiss", id });
  }, []);

  const showToast = useCallback((message: string, tone: ActionToastTone = "success") => {
    dispatch({ type: "push", message, tone });
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    for (const toast of state.toasts) {
      if (timers.has(toast.id)) continue;
      timers.set(
        toast.id,
        setTimeout(() => {
          timers.delete(toast.id);
          dispatch({ type: "dismiss", id: toast.id });
        }, actionToastDurationMs(toast.tone)),
      );
    }
    for (const [id, timer] of timers) {
      if (!state.toasts.some((toast) => toast.id === id)) {
        clearTimeout(timer);
        timers.delete(id);
      }
    }
  }, [state.toasts]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  return {
    toasts: state.toasts,
    showToast,
    dismissToast,
    viewport: <ActionToastViewport toasts={state.toasts} onDismiss={dismissToast} />,
  };
}
