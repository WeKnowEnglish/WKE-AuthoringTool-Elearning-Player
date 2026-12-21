"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClassroomInk, InkCommand } from "@/lib/virtual-classroom/ink";

type Result = { ink: ClassroomInk; version: number };
type State = Result & { sessionId: string };

export function useClassroomInk(sessionId: string | undefined, watching: boolean) {
  const [latest, setLatest] = useState<State | null>(null);
  const [unsupported, setUnsupported] = useState<string | undefined>();
  const [error, setError] = useState("");
  const mutations = useRef(Promise.resolve());
  const url = sessionId ? `/api/virtual-classroom/${encodeURIComponent(sessionId)}/ink` : null;

  const receive = useCallback((payload: Result) => {
    if (!sessionId) return;
    setLatest((current) => current?.sessionId === sessionId && current.version >= payload.version
      ? current : { ...payload, sessionId });
  }, [sessionId]);

  useEffect(() => {
    if (!url || !watching) return;
    const controller = new AbortController();
    let timer: number;
    let available = true;
    async function refresh() {
      try {
        if (!url || controller.signal.aborted) return;
        const response = await fetch(url, { signal: controller.signal, cache: "no-store" });
        if (controller.signal.aborted) return;
        if (response.status === 404) { available = false; setUnsupported(sessionId); return; }
        if (response.ok) {
          const payload = await response.json() as Result;
          if (!controller.signal.aborted) { receive(payload); setError(""); }
        } else setError("Couldn’t load class drawing. Retrying…");
      } catch {
        if (!controller.signal.aborted) setError("Couldn’t load class drawing. Retrying…");
      } finally {
        if (available && !controller.signal.aborted) timer = window.setTimeout(refresh, 1500);
      }
    }
    void refresh();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [receive, sessionId, url, watching]);

  const send = useCallback((command: InkCommand) => {
    if (!url) return Promise.resolve(false);
    const task = mutations.current.then(async () => {
      try {
        const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(command) });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Couldn’t save drawing.");
        receive(payload as Result);
        setError("");
        return true;
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Couldn’t save drawing.");
        return false;
      }
    });
    mutations.current = task.then(() => {});
    return task;
  }, [receive, url]);

  return { ink: latest?.sessionId === sessionId ? latest?.ink ?? null : null,
    supported: Boolean(sessionId && unsupported !== sessionId), error, send };
}
