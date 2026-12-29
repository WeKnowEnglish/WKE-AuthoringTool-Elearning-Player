"use client";

import { useCallback, useEffect, useRef } from "react";

async function postLobbyPresence(
  sessionId: string,
  event: "join" | "heartbeat" | "leave",
): Promise<void> {
  try {
    await fetch(`/api/virtual-classroom/${encodeURIComponent(sessionId)}/attendance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event }),
      keepalive: event === "leave",
    });
  } catch {
    // Never block waiting-room UX.
  }
}

export function useLobbyPresence(sessionId: string, enabled = true): () => void {
  const joinedSessionId = useRef<string | null>(null);
  const pendingLeave = useRef<{ sessionId: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const leave = useCallback(() => {
    if (joinedSessionId.current !== sessionId) return;
    joinedSessionId.current = null;
    // Start before navigation: full-document exits do not unmount React and
    // cannot rely on the deferred effect cleanup running.
    void postLobbyPresence(sessionId, "leave");
  }, [sessionId]);

  useEffect(() => {
    if (!enabled || !sessionId.trim()) return;
    if (pendingLeave.current) {
      clearTimeout(pendingLeave.current.timer);
      // Cancel only a replay/rejoin of the same room. A different room must
      // still record the old exit or the teacher's roster keeps a ghost learner.
      if (pendingLeave.current.sessionId !== sessionId) {
        void postLobbyPresence(pendingLeave.current.sessionId, "leave");
      }
      pendingLeave.current = null;
    }
    if (joinedSessionId.current !== sessionId) {
      joinedSessionId.current = sessionId;
      void postLobbyPresence(sessionId, "join");
    }
    const heartbeat = setInterval(() => {
      if (joinedSessionId.current === sessionId) void postLobbyPresence(sessionId, "heartbeat");
    }, 30_000);
    return () => {
      clearInterval(heartbeat);
      // React development mode deliberately remounts effects. Deferring the
      // leave lets that probe reuse the same attendance record, while a real
      // exit still records a leave promptly.
      const timer = setTimeout(() => {
        if (joinedSessionId.current === sessionId) void postLobbyPresence(sessionId, "leave");
        if (joinedSessionId.current === sessionId) joinedSessionId.current = null;
        pendingLeave.current = null;
      }, 250);
      pendingLeave.current = { sessionId, timer };
    };
  }, [sessionId, enabled]);
  return leave;
}
