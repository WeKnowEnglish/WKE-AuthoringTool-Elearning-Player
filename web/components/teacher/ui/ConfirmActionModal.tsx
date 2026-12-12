"use client";

import {
  useCallback,
  useEffect,
  useId,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import {
  INITIAL_CONFIRM_ACTION_STATE,
  confirmActionReducer,
  normalizeConfirmRequest,
  type ConfirmActionRequest,
  type ConfirmActionTone,
} from "@/lib/teacher-ui/action-feedback-state";

export type ConfirmActionModalProps = {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmActionTone;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Accessible in-app replacement for window.confirm(). Focus starts on the
 * safe choice (Cancel), Escape and the backdrop cancel, and focus returns to
 * the button that opened it.
 */
export function ConfirmActionModal({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = "default",
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmActionModalProps) {
  const titleId = useId();
  const messageId = useId();
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const copy = normalizeConfirmRequest({ title, message, confirmLabel, cancelLabel, tone });

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current =
      typeof document !== "undefined" && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    cancelRef.current?.focus();
    return () => {
      restoreFocusRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const confirmClass =
    copy.tone === "danger"
      ? "bg-rose-700 text-white hover:bg-rose-600 focus-visible:ring-rose-300"
      : "bg-stone-900 text-white hover:bg-stone-800 focus-visible:ring-stone-300";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={copy.message ? messageId : undefined}
        className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            if (!busy) onCancel();
            return;
          }
          if (event.key === "Tab") {
            // Keep focus inside the two buttons.
            const first = cancelRef.current;
            const last = confirmRef.current;
            if (!first || !last) return;
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }
        }}
      >
        <h2 id={titleId} className="text-base font-bold text-stone-900">
          {copy.title}
        </h2>
        {copy.message ? (
          <p id={messageId} className="mt-2 text-sm leading-relaxed text-stone-600">
            {copy.message}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="inline-flex min-h-10 items-center rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-300 disabled:opacity-50"
          >
            {copy.cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={"inline-flex min-h-10 items-center rounded-xl px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50 " + confirmClass}
          >
            {busy ? "Working…" : copy.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Promise-based confirm: `if (!(await confirm({ title: "Delete track?" }))) return;`
 * Render `dialog` once in the component tree.
 */
export function useConfirmAction(): {
  confirm: (request: ConfirmActionRequest | string) => Promise<boolean>;
  dialog: ReactNode;
} {
  const [state, dispatch] = useReducer(confirmActionReducer, INITIAL_CONFIRM_ACTION_STATE);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback(
    (value: boolean) => {
      const resolve = resolverRef.current;
      resolverRef.current = null;
      dispatch({ type: "settle", requestId: state.requestId });
      resolve?.(value);
    },
    [state.requestId],
  );

  const confirm = useCallback((request: ConfirmActionRequest | string) => {
    // A newer request cancels any request still waiting.
    resolverRef.current?.(false);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      dispatch({ type: "open", request });
    });
  }, []);

  useEffect(
    () => () => {
      resolverRef.current?.(false);
      resolverRef.current = null;
    },
    [],
  );

  const dialog =
    state.status === "open" ? (
      <ConfirmActionModal
        key={state.requestId}
        open
        title={state.request.title}
        message={state.request.message}
        confirmLabel={state.request.confirmLabel}
        cancelLabel={state.request.cancelLabel}
        tone={state.request.tone}
        onConfirm={() => settle(true)}
        onCancel={() => settle(false)}
      />
    ) : null;

  return { confirm, dialog };
}
