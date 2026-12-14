/**
 * Pure state for in-app confirmation modals and non-blocking toasts, used in
 * place of window.confirm() and silent saves.
 */

export type ConfirmActionTone = "danger" | "default";

export type ConfirmActionRequest = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmActionTone;
};

export type NormalizedConfirmActionRequest = Required<Omit<ConfirmActionRequest, "message">> & {
  message: string;
};

export function normalizeConfirmRequest(
  request: ConfirmActionRequest | string,
): NormalizedConfirmActionRequest {
  const input = typeof request === "string" ? { title: request } : request;
  const tone = input.tone ?? "default";
  return {
    title: input.title.trim() || "Are you sure?",
    message: input.message?.trim() ?? "",
    tone,
    confirmLabel: input.confirmLabel?.trim() || (tone === "danger" ? "Delete" : "Confirm"),
    cancelLabel: input.cancelLabel?.trim() || "Cancel",
  };
}

export type ConfirmActionState =
  | { status: "closed"; requestId: number }
  | { status: "open"; requestId: number; request: NormalizedConfirmActionRequest };

export type ConfirmActionEvent =
  | { type: "open"; request: ConfirmActionRequest | string }
  | { type: "settle"; requestId: number };

export const INITIAL_CONFIRM_ACTION_STATE: ConfirmActionState = {
  status: "closed",
  requestId: 0,
};

export function confirmActionReducer(
  state: ConfirmActionState,
  event: ConfirmActionEvent,
): ConfirmActionState {
  if (event.type === "open") {
    return {
      status: "open",
      requestId: state.requestId + 1,
      request: normalizeConfirmRequest(event.request),
    };
  }
  // Ignore stale settles from an earlier request.
  if (state.status !== "open" || event.requestId !== state.requestId) return state;
  return { status: "closed", requestId: state.requestId };
}

export type ActionToastTone = "success" | "info" | "error";

export type ActionToastItem = {
  id: number;
  message: string;
  tone: ActionToastTone;
};

export const MAX_VISIBLE_TOASTS = 3;

export function actionToastDurationMs(tone: ActionToastTone): number {
  return tone === "error" ? 6500 : 3500;
}

export type ActionToastState = { nextId: number; toasts: ActionToastItem[] };

export const INITIAL_ACTION_TOAST_STATE: ActionToastState = { nextId: 1, toasts: [] };

export type ActionToastEvent =
  | { type: "push"; message: string; tone?: ActionToastTone }
  | { type: "dismiss"; id: number };

export function actionToastReducer(
  state: ActionToastState,
  event: ActionToastEvent,
): ActionToastState {
  if (event.type === "dismiss") {
    return { ...state, toasts: state.toasts.filter((toast) => toast.id !== event.id) };
  }
  const message = event.message.trim();
  if (!message) return state;
  const tone = event.tone ?? "success";
  const item: ActionToastItem = { id: state.nextId, message, tone };
  // Repeating the same message replaces the old toast instead of stacking.
  const rest = state.toasts.filter((toast) => !(toast.message === message && toast.tone === tone));
  return {
    nextId: state.nextId + 1,
    toasts: [...rest, item].slice(-MAX_VISIBLE_TOASTS),
  };
}
