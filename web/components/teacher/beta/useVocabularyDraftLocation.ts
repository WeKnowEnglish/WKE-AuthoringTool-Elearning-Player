"use client";
import { useEffect } from "react";
import { useBetaVocabularyEditorSession } from "./BetaVocabularyEditorSession";

/** Bookmark only server-acknowledged IDs; never reload/remount a dirty editor. */
export function useVocabularyDraftLocation(activityId: string | null, enabled: boolean) {
  const session=useBetaVocabularyEditorSession();
  useEffect(() => {
    if (!enabled) return;
    if(activityId&&session)void session.ensureActivity(activityId).catch(()=>{});
    const url = new URL(window.location.href);
    if (url.pathname !== "/teacher/activity-builder/vocabulary-lists") return;
    if (activityId) url.searchParams.set("activity", activityId);
    else url.searchParams.delete("activity");
    const next = `${url.pathname}${url.search}${url.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [activityId, enabled, session?.ensureActivity]);
}
