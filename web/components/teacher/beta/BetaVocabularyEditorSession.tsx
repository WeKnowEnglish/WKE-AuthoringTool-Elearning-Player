"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { readBetaDraft } from "@/lib/teacher-access/beta-vocabulary-flow";
import { activityEditorIdentity, draftEditorIdentity, claimBetaEditor, announceBetaEditor, focusBetaEditor, type EditorLease } from "@/lib/teacher-access/beta-editor-coordination";

type Session = { initialDraftId: string; ensureActivity: (id: string) => Promise<boolean> };
const SessionContext = createContext<Session | null>(null);
export const useBetaVocabularyEditorSession = () => useContext(SessionContext);

/** One active editor for this teacher/activity, including guided and advanced views. */
export function BetaVocabularyEditorSession({ ownerId, activityId, draftId, children }: { ownerId: string; activityId?: string; draftId?: string; children: ReactNode }) {
  const [status, setStatus] = useState<"opening" | "editing" | "blocked" | "error">("opening");
  const [seed, setSeed] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const identityRef = useRef("");
  const registerRef = useRef<((identity: string) => Promise<boolean>) | null>(null);
  const forcedIdentity = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    const leases = new Map<string, EditorLease>(), pending = new Map<string, Promise<boolean>>(), identities = new Set<string>();
    let stopAnnouncement = () => {};
    const originalName = window.name, windowName = `wke-beta-editor-${crypto.randomUUID()}`;
    const releaseAll = () => { stopAnnouncement(); for (const lease of leases.values()) lease.release(); leases.clear(); identities.clear(); if (window.name === windowName) window.name = originalName; };
    const register = (identity: string): Promise<boolean> => {
      if (leases.has(identity)) return Promise.resolve(true);
      const running = pending.get(identity); if (running) return running;
      const work = (async () => {
        const lease = await claimBetaEditor(ownerId, identity);
        if (!active) { lease?.release(); return false; }
        if (!lease) return false;
        leases.set(identity, lease); identities.add(identity); return true;
      })();
      pending.set(identity, work); void work.finally(() => pending.delete(identity)).catch(() => {}); return work;
    };
    registerRef.current = async identity => {
      if (await register(identity)) return true;
      if (active) { identityRef.current = identity; forcedIdentity.current = identity; releaseAll(); setStatus("blocked"); }
      return false;
    };
    setStatus("opening"); setError("");
    void (async () => {
      try {
        const initialDraftId = draftId || activityId || crypto.randomUUID();
        const local = readBetaDraft(ownerId, initialDraftId, window.localStorage);
        const source = activityId || local?.sourceId;
        const identity = forcedIdentity.current || (source ? activityEditorIdentity(source) : draftEditorIdentity(local?.document.id || initialDraftId));
        identityRef.current = identity;
        if (!await register(identity)) { if (active) setStatus("blocked"); return; }
        if (!active) return;
        window.name = windowName; stopAnnouncement = announceBetaEditor(ownerId, identities, windowName);
        setSeed(initialDraftId); setStatus("editing");
      } catch (cause) { if (active) { releaseAll(); setError(cause instanceof Error ? cause.message : "The editor could not be opened safely."); setStatus("error"); } }
    })();
    return () => { active = false; registerRef.current = null; releaseAll(); };
  }, [ownerId, activityId, draftId, attempt]);

  const ensureActivity = useCallback((id: string) => registerRef.current?.(activityEditorIdentity(id)) ?? Promise.resolve(false), []);
  if (status === "editing") return <SessionContext.Provider value={{ initialDraftId: seed, ensureActivity }}>{children}</SessionContext.Provider>;
  if (status === "opening") return <p role="status" className="p-6">Opening your activity…</p>;
  return <main className="mx-auto max-w-2xl space-y-4 p-6">
    <h1 className="text-2xl font-semibold">{status === "blocked" ? "This activity is already open" : "Editor unavailable"}</h1>
    <p role="status">{status === "blocked" ? "Continue in the existing editor. Its unfinished work stays there; this tab has not opened another editable copy. If your browser does not switch tabs, select the open editor manually." : error}</p>
    {status === "blocked" ? <button type="button" className="rounded-lg bg-teal-800 px-4 py-2 text-white" onClick={() => void focusBetaEditor(ownerId, identityRef.current)}>Switch to open editor</button> : null}
    <button type="button" className="ml-3 rounded-lg border px-4 py-2" onClick={() => setAttempt(value => value + 1)}>{status === "blocked" ? "Check again after closing it" : "Retry opening"}</button>
    <Link className="block underline" href="/teacher/activities">Back to My activities</Link>
  </main>;
}
