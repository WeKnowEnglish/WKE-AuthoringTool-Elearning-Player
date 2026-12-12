import { describe, expect, it } from "vitest";
import {
  INITIAL_ACTION_TOAST_STATE,
  INITIAL_CONFIRM_ACTION_STATE,
  MAX_VISIBLE_TOASTS,
  actionToastDurationMs,
  actionToastReducer,
  confirmActionReducer,
  normalizeConfirmRequest,
} from "@/lib/teacher-ui/action-feedback-state";

describe("normalizeConfirmRequest", () => {
  it("fills friendly defaults", () => {
    expect(normalizeConfirmRequest("Delete track?")).toEqual({
      title: "Delete track?",
      message: "",
      tone: "default",
      confirmLabel: "Confirm",
      cancelLabel: "Cancel",
    });
    expect(normalizeConfirmRequest({ title: " ", tone: "danger" })).toMatchObject({
      title: "Are you sure?",
      confirmLabel: "Delete",
    });
    expect(
      normalizeConfirmRequest({ title: "Reset?", confirmLabel: "Reset", cancelLabel: "Keep" }),
    ).toMatchObject({ confirmLabel: "Reset", cancelLabel: "Keep" });
  });
});

describe("confirmActionReducer", () => {
  it("opens and settles the current request", () => {
    const open = confirmActionReducer(INITIAL_CONFIRM_ACTION_STATE, {
      type: "open",
      request: { title: "Remove word?" },
    });
    expect(open.status).toBe("open");
    expect(open.requestId).toBe(1);
    const closed = confirmActionReducer(open, { type: "settle", requestId: 1 });
    expect(closed).toEqual({ status: "closed", requestId: 1 });
  });

  it("ignores stale settles", () => {
    const first = confirmActionReducer(INITIAL_CONFIRM_ACTION_STATE, { type: "open", request: "A" });
    const second = confirmActionReducer(first, { type: "open", request: "B" });
    expect(confirmActionReducer(second, { type: "settle", requestId: 1 })).toBe(second);
    expect(confirmActionReducer(INITIAL_CONFIRM_ACTION_STATE, { type: "settle", requestId: 0 })).toBe(
      INITIAL_CONFIRM_ACTION_STATE,
    );
  });
});

describe("actionToastReducer", () => {
  it("pushes, dedupes, caps and dismisses toasts", () => {
    let state = actionToastReducer(INITIAL_ACTION_TOAST_STATE, { type: "push", message: "Word list saved" });
    expect(state.toasts).toEqual([{ id: 1, message: "Word list saved", tone: "success" }]);
    state = actionToastReducer(state, { type: "push", message: "Word list saved" });
    expect(state.toasts).toHaveLength(1);
    expect(state.toasts[0].id).toBe(2);
    state = actionToastReducer(state, { type: "push", message: "  " });
    expect(state.toasts).toHaveLength(1);
    for (const message of ["a", "b", "c", "d"]) {
      state = actionToastReducer(state, { type: "push", message, tone: "info" });
    }
    expect(state.toasts).toHaveLength(MAX_VISIBLE_TOASTS);
    expect(state.toasts.map((t) => t.message)).toEqual(["b", "c", "d"]);
    state = actionToastReducer(state, { type: "dismiss", id: state.toasts[0].id });
    expect(state.toasts.map((t) => t.message)).toEqual(["c", "d"]);
  });

  it("keeps errors on screen longer", () => {
    expect(actionToastDurationMs("error")).toBeGreaterThan(actionToastDurationMs("success"));
  });
});
