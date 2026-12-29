"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function homeworkAnswerDraftKey(studentId: string, homeworkId: string, kind: string) {
  // The assignment schema has one canonical attempt per learner/assignment.
  return "wke-homework-input-v1:" + JSON.stringify([studentId, homeworkId, kind]);
}

/** Device recovery for legacy completion-only assignments. Never teacher evidence. */
export function useHomeworkAnswerDraft<T extends string = string>({ studentId, homeworkId, kind, completed, allowedValues }: {
  studentId?: string; homeworkId: string; kind: string; completed: boolean; allowedValues?: readonly T[];
}) {
  const enabled = !!studentId && !completed;
  const key = studentId ? homeworkAnswerDraftKey(studentId, homeworkId, kind) : null;
  const current = useRef<{ answers: Record<string, T>; finished: boolean }>({ answers: {}, finished: false });
  const [answers, setAnswerState] = useState<Record<string, T>>({});
  const [finished, setFinishedState] = useState(false);
  const [ready, setReady] = useState(!enabled);
  const [device, setDevice] = useState<"none" | "kept" | "unavailable">("none");
  const closed = useRef(completed);
  useEffect(() => {
    if (!enabled || !key) return;
    const timer = window.setTimeout(() => {
      try {
        const value = JSON.parse(localStorage.getItem(key) ?? "null");
        if (value?.version === 1 && value.answers && typeof value.answers === "object" && !Array.isArray(value.answers)) {
          const restored = Object.fromEntries(Object.entries(value.answers).filter((entry): entry is [string, T] => typeof entry[1] === "string" && (!allowedValues || allowedValues.includes(entry[1] as T))));
          current.current = { answers: restored, finished: value.finished === true };
          setAnswerState(restored); setFinishedState(current.current.finished); setDevice("kept");
        }
      } catch { /* A missing or damaged backup must not block the activity. */ }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  // Allowed values are a fixed activity contract, not a changing input.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key]);
  const persist = useCallback(() => {
    if (!enabled || !key || closed.current) return;
    try { localStorage.setItem(key, JSON.stringify({ version: 1, ...current.current })); setDevice("kept"); }
    catch { setDevice("unavailable"); }
  }, [enabled, key]);
  const setAnswers = useCallback((next: Record<string, T> | ((previous: Record<string, T>) => Record<string, T>)) => {
    if (!ready || (closed.current && !completed)) return;
    const resolved = typeof next === "function" ? next(current.current.answers) : next;
    if (resolved === current.current.answers) return;
    current.current = { ...current.current, answers: resolved };
    setAnswerState(resolved); persist();
  }, [persist, ready, completed]);
  const setFinished = useCallback((next: boolean) => {
    if (!ready || (closed.current && !completed)) return;
    current.current = { ...current.current, finished: next };
    setFinishedState(next); persist();
  }, [persist, ready, completed]);
  function confirmCompletion() {
    closed.current = true;
    if (key) try { localStorage.removeItem(key); } catch { /* confirmed completion remains authoritative */ }
  }
  const notice = device === "unavailable" ? <p role="alert">This device cannot keep your answers. Finish and save before leaving.</p> : device === "kept" ? <p role="status">Answers kept on this device. Completion is confirmed separately.</p> : null;
  return { answers, setAnswers, finished, setFinished, ready, notice, confirmCompletion };
}
