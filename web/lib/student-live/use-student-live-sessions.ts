"use client";

import { useEffect, useState } from "react";
import type { StudentClassLiveSession } from "./types";

export function useStudentLiveSessions(initial: StudentClassLiveSession[], classId?: string) {
  const [latest, setLatest] = useState<{ classId?: string; sessions: StudentClassLiveSession[] } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const url = classId ? `/api/student/live-classes?classId=${encodeURIComponent(classId)}` : "/api/student/live-classes";
    let checking = false;
    let nextCheck = 0;
    async function check() {
      if (document.visibilityState === "hidden" || checking || controller.signal.aborted) return;
      checking = true;
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (response.ok) {
          const { sessions } = await response.json() as { sessions: StudentClassLiveSession[] };
          if (!controller.signal.aborted) setLatest({ classId, sessions });
        }
      } catch {
        // Keep the last confirmed status during a transient connection failure.
      } finally {
        checking = false;
      }
    }
    function schedule() {
      void check().finally(() => {
        if (!controller.signal.aborted) nextCheck = window.setTimeout(schedule, 15_000);
      });
    }
    schedule();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      window.clearTimeout(nextCheck);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [classId]);

  return latest && latest.classId === classId ? latest.sessions : initial;
}
