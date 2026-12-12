"use client";

import { useCallback, useEffect, useState } from "react";
import { playSfx } from "@/lib/audio/sfx";
import {
  AUDIO_MUTED_CHANGED_EVENT,
  getProgressSnapshot,
  setAudioMuted,
} from "@/lib/progress/local-storage";

/** Preview callers can disable student preference storage entirely. */
export function useAudioMuted(enabled = true) {
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const sync = () => {
      setMuted(getProgressSnapshot().audioMuted === true);
    };
    queueMicrotask(sync);
    window.addEventListener(AUDIO_MUTED_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUDIO_MUTED_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [enabled]);

  const toggleMuted = useCallback(() => {
    if (!enabled) { setMuted(value => !value); return; }
    const wasMuted = getProgressSnapshot().audioMuted === true;
    const next = !wasMuted;
    playSfx("tap", wasMuted);
    setAudioMuted(next);
    setMuted(next);
  }, [enabled]);

  return { muted, toggleMuted };
}
