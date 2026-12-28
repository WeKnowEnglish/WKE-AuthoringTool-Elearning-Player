"use client";

import { useEffect, useRef, useState } from "react";
import { clearCollectionDraft, applyCollectionConflicts, readCollectionDraft, restoreCollectionDraft, writeCollectionDraft, type CollectionConflict, type CollectionResponses } from "@/lib/homework-collections/draft-storage";
import type { HomeworkTemplatePartSnapshot } from "./homework-template-submission";

/** One canonical template attempt per learner/assignment; unique part instance IDs. */
export function useTemplateAnswerDraft({ studentId, homeworkId, initialParts, partIds, readOnly }: {
  studentId?: string; homeworkId?: string; initialParts: Record<string, HomeworkTemplatePartSnapshot>;
  partIds: readonly string[]; readOnly: boolean;
}) {
  const initial = Object.fromEntries(partIds.map(id => [id, { answers: initialParts[id]?.answers ?? {} }]));
  const baseline = useRef<CollectionResponses>(initial);
  const current = useRef<CollectionResponses>(initial);
  const [responses, setResponses] = useState(initial);
  const [conflicts, setConflicts] = useState<CollectionConflict[]>([]);
  const enabled = !!studentId && !!homeworkId && !readOnly;
  const [ready, setReady] = useState(!enabled);
  const [device, setDevice] = useState<"none" | "kept" | "unavailable">("none");
  const initialized = useRef(false);
  const closed = useRef(readOnly);
  const draftId = homeworkId + ":template-parts";
  useEffect(() => {
    if (!enabled || !studentId || initialized.current) return;
    const timer = window.setTimeout(() => {
      initialized.current = true;
      let restored = baseline.current;
      const foundConflicts: CollectionConflict[] = [];
      let dirty = false;
      for (const partId of partIds) {
        const local = readCollectionDraft(studentId, draftId + ":" + partId);
        if (!local) continue;
        const recovered = restoreCollectionDraft(restored, local, new Set([partId]));
        restored = recovered.responses;
        foundConflicts.push(...recovered.conflicts);
        dirty ||= recovered.dirty;
      }
      current.current = restored;
      setResponses(restored);
      setConflicts(foundConflicts);
      if (dirty || foundConflicts.length) setDevice("kept");
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, studentId, draftId, partIds]);
  function persist(next: CollectionResponses, forceIds: readonly string[] = []) {
    const previous = current.current;
    current.current = next;
    setResponses(next);
    if (!enabled || !studentId) return;
    let available = true;
    for (const partId of partIds) {
      if (!forceIds.includes(partId) && JSON.stringify(previous[partId]) === JSON.stringify(next[partId])) continue;
      available = writeCollectionDraft(studentId, draftId + ":" + partId, {
        version: 1, base: { [partId]: baseline.current[partId] ?? { answers: {} } },
        responses: { [partId]: next[partId] ?? { answers: {} } }, activePartId: partId,
      }) && available;
    }
    setDevice(available ? "kept" : "unavailable");
  }
  function change(partId: string, answers: Record<string, string>) {
    if (closed.current || !ready || conflicts.length) return;
    persist({ ...current.current, [partId]: { answers } });
  }
  function acknowledge(partId: string, answers: Record<string, string>) {
    if (closed.current) return;
    baseline.current = { ...baseline.current, [partId]: { answers } };
    // Keep every other unsaved part, including deliberate clears.
    persist(current.current, [partId]);
    if (JSON.stringify(current.current) === JSON.stringify(baseline.current)) setDevice("none");
  }
  function resolve(keepDevice: boolean) {
    persist(keepDevice ? applyCollectionConflicts(current.current, conflicts) : current.current, partIds);
    setConflicts([]);
  }
  function close() {
    closed.current = true;
    if (studentId && homeworkId) partIds.forEach(partId => clearCollectionDraft(studentId, draftId + ":" + partId));
  }
  const notice = <>
    {conflicts.length ? <div role="alert">Your answers changed on this device and another device. Choose which to keep for those answers.
      <button type="button" className="m-1 min-h-11 rounded-lg border bg-white px-3" onClick={() => resolve(true)}>Keep this device&apos;s answers</button>
      <button type="button" onClick={() => resolve(false)}>Keep server&apos;s answers</button>
    </div> : null}
    {device === "unavailable" ? <p role="alert">This device cannot keep a backup. Save this part before leaving.</p> : device === "kept" && !conflicts.length ? <p role="status">Answers kept on this device until you save this part.</p> : null}
  </>;
  return { responses, change, acknowledge, close, notice, ready, device, blocked: !ready || conflicts.length > 0 };
}
