import { scopedLocalStorageKey } from "@/lib/auth/scoped-local-storage";
import type { HomeworkCollectionAttempt } from "@/lib/homework-collections";

export type CollectionResponses = Record<string, { answers: Record<string, string> }>;
export type CollectionDraft = {
  version: 1;
  base: CollectionResponses;
  responses: CollectionResponses;
  activePartId: string | null;
};
export type CollectionConflict = { partId: string; answerId: string; localValue: string; serverValue: string };

const KEY = "wke-homework-collection-draft-v1";
export function collectionDraftKey(studentId: string, homeworkId: string) {
  return scopedLocalStorageKey(`${KEY}:${homeworkId}`, studentId);
}

export function collectionResponsesFromAttempt(attempt?: HomeworkCollectionAttempt | null): CollectionResponses {
  if (!attempt) return {};
  return Object.fromEntries(Object.entries(attempt.content.parts).map(([partId, part]) => [
    partId, { answers: { ...part.answers } },
  ]));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function parseResponses(value: unknown): CollectionResponses | null {
  if (!isRecord(value)) return null;
  const parts: Array<[string, { answers: Record<string, string> }]> = [];
  for (const [partId, part] of Object.entries(value)) {
    if (!isRecord(part) || !isRecord(part.answers)) return null;
    const entries = Object.entries(part.answers);
    if (entries.some(([, answer]) => typeof answer !== "string")) return null;
    parts.push([partId, { answers: Object.fromEntries(entries as Array<[string, string]>) }]);
  }
  return Object.fromEntries(parts);
}

export function readCollectionDraft(studentId: string, homeworkId: string): CollectionDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(collectionDraftKey(studentId, homeworkId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1 ||
        !(parsed.activePartId === null || typeof parsed.activePartId === "string")) return null;
    const base = parseResponses(parsed.base), responses = parseResponses(parsed.responses);
    if (!base || !responses) return null;
    return { version: 1, base, responses, activePartId: parsed.activePartId };
  } catch {
    return null;
  }
}

export function writeCollectionDraft(studentId: string, homeworkId: string, draft: CollectionDraft): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(collectionDraftKey(studentId, homeworkId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearCollectionDraft(studentId: string, homeworkId: string) {
  if (typeof window === "undefined") return;
  try { window.localStorage.removeItem(collectionDraftKey(studentId, homeworkId)); } catch { /* best effort */ }
}

export function setCollectionAnswer(responses: CollectionResponses, partId: string, answerId: string, value: string): CollectionResponses {
  const answers = { ...responses[partId]?.answers };
  if (value === "") delete answers[answerId];
  else answers[answerId] = value;
  return { ...responses, [partId]: { answers } };
}

/**
 * Restore unsynced edits without overwriting work from another device. Server is
 * authoritative for unchanged answers and conflicts until the learner chooses.
 * Empty strings and missing answers are equivalent, so a deliberate clear is
 * preserved as a local edit relative to the cached server baseline.
 */
export function restoreCollectionDraft(
  server: CollectionResponses, draft: CollectionDraft, allowedPartIds: ReadonlySet<string>,
): { responses: CollectionResponses; conflicts: CollectionConflict[]; dirty: boolean } {
  let responses = server;
  const conflicts: CollectionConflict[] = [];
  let dirty = false;
  for (const partId of allowedPartIds) {
    const before = draft.base[partId]?.answers ?? {};
    const local = draft.responses[partId]?.answers ?? {};
    const remote = server[partId]?.answers ?? {};
    for (const answerId of new Set([...Object.keys(before), ...Object.keys(local)])) {
      const baseValue = before[answerId] ?? "";
      const localValue = local[answerId] ?? "";
      const serverValue = remote[answerId] ?? "";
      if (localValue === baseValue || localValue === serverValue) continue;
      if (serverValue !== baseValue) {
        conflicts.push({ partId, answerId, localValue, serverValue });
        continue;
      }
      responses = setCollectionAnswer(responses, partId, answerId, localValue);
      dirty = true;
    }
  }
  return { responses, conflicts, dirty };
}

export function applyCollectionConflicts(responses: CollectionResponses, conflicts: readonly CollectionConflict[]): CollectionResponses {
  return conflicts.reduce((current, conflict) =>
    setCollectionAnswer(current, conflict.partId, conflict.answerId, conflict.localValue), responses);
}
