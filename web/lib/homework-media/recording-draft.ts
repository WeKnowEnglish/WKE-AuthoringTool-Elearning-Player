/** Local-only raw audio recovery. No hosted storage or submission evidence. */
export type RecordingDraftScope = { studentId: string; homeworkId: string; kind: string; partId: string; responseId: string };
export type RecordingDraft = { id: string; blob: Blob; durationMs: number; createdAt: number };
export function recordingDraftKey(scope: RecordingDraftScope) {
  return JSON.stringify([scope.studentId, scope.homeworkId, scope.kind, scope.partId, scope.responseId]);
}
async function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("wke-homework-recording-drafts", 1);
    request.onupgradeneeded = () => { request.result.createObjectStore("clips"); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Device recording storage is unavailable."));
  });
}
async function transact<T>(scope: RecordingDraftScope, mode: IDBTransactionMode, operation: (store: IDBObjectStore, key: string, result: (value: T) => void) => void): Promise<T> {
  const database = await open();
  return new Promise<T>((resolve, reject) => {
    let value: T;
    const tx = database.transaction("clips", mode);
    tx.oncomplete = () => { database.close(); resolve(value); };
    tx.onabort = tx.onerror = () => { database.close(); reject(tx.error ?? new Error("Device recording storage failed.")); };
    try { operation(tx.objectStore("clips"), recordingDraftKey(scope), next => { value = next; }); }
    catch (error) { database.close(); reject(error); }
  });
}
export function readRecordingDraft(scope: RecordingDraftScope): Promise<RecordingDraft | null> {
  return transact(scope, "readonly", (store, key, result) => {
    const request = store.get(key);
    request.onsuccess = () => {
      const value = request.result;
      if (!value || typeof value.id !== "string" || !Number.isFinite(value.durationMs) || !Number.isFinite(value.createdAt)) { result(null); return; }
      const blob = value.bytes instanceof ArrayBuffer && value.bytes.byteLength > 0 && typeof value.mimeType === "string"
        ? new Blob([value.bytes], { type: value.mimeType }) : null;
      result(blob ? { id: value.id, blob, durationMs: value.durationMs, createdAt: value.createdAt } : null);
    };
  });
}
export async function writeRecordingDraft(scope: RecordingDraftScope, draft: RecordingDraft): Promise<void> {
  // Raw bytes avoid Blob serialization failures in WebKit IndexedDB.
  const stored = { id: draft.id, bytes: await draft.blob.arrayBuffer(), mimeType: draft.blob.type, durationMs: draft.durationMs, createdAt: draft.createdAt };
  return transact(scope, "readwrite", (store, key, result) => {
    const request = store.get(key);
    request.onsuccess = () => { if (!request.result || request.result.createdAt <= draft.createdAt) store.put(stored, key); result(undefined); };
  });
}
export function clearRecordingDraft(scope: RecordingDraftScope, draftId: string): Promise<void> {
  return transact(scope, "readwrite", (store, key, result) => {
    const request = store.get(key);
    request.onsuccess = () => { if (request.result?.id === draftId) store.delete(key); result(undefined); };
  });
}
