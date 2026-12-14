"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { BetaQuizPreview } from "@/components/teacher/beta/BetaQuizPreview";
import { parseGamesMcQuizLessonPlayerPack } from "@/lib/games-mc-quiz/parse-games-pack";
import { parseGamesFlashcardsLessonPlayerPack } from "@/lib/games-flashcards/parse-games-pack";
import { parseGamesLetterMixupLessonPlayerPack } from "@/lib/games-letter-mixup/parse-games-pack";
import type { LessonScreenRow } from "@/lib/lesson/types";

const Player = dynamic(() => import("@/components/lesson/LessonPlayer").then(m => m.LessonPlayer), { ssr: false });
type Parsed = ReturnType<typeof parsePack>;
function parsePack(format: string, raw: unknown) {
  if (format === "multiple_choice") return parseGamesMcQuizLessonPlayerPack(raw);
  if (format === "flashcards") return parseGamesFlashcardsLessonPlayerPack(raw);
  if (format === "letter_mixup") return parseGamesLetterMixupLessonPlayerPack(raw);
  throw new Error("This practice type needs the advanced preview.");
}

/** Read the teacher-owned saved pack. Preview callbacks never publish or assign work. */
export function BetaActivityPreview({ activityId, onClose, onReviewed, expectedSourceFingerprint }: { activityId: string; onClose: () => void; onReviewed?: () => void; expectedSourceFingerprint?: string }) {
  const [state, setState] = useState<{ id: string; pack?: Parsed; error?: string }>({ id: activityId });
  const [retry, setRetry] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState({ id: activityId });
    void (async () => {
      try {
        const response = await fetch(`/api/studio/activities/${encodeURIComponent(activityId)}`, { credentials: "same-origin", signal: controller.signal });
        const result = await response.json();
        if (!response.ok || result.ok !== true) throw new Error("This activity could not be loaded. Your draft is still available below.");
        if (expectedSourceFingerprint && result.source?.generation?.sourceFingerprint !== expectedSourceFingerprint) throw new Error("This saved practice no longer matches these words. Return to Build before using it.");
        const pack = parsePack(result.format, result.pack);
        if (active) setState({ id: activityId, pack });
      } catch (error) {
        if (active) setState({ id: activityId, error: error instanceof Error ? error.message : "Preview unavailable." });
      }
    })();
    return () => { active = false; controller.abort(); };
  }, [activityId, retry, expectedSourceFingerprint]);
  const current = state.id === activityId ? state : { id: activityId };
  const screens: LessonScreenRow[] = (current.pack?.screens ?? []).map((payload, index) => ({ id: `preview-${activityId}-${index}`, lesson_id: `preview-${activityId}`, order_index: index, screen_type: "interaction", payload }));
  return <section aria-label="Activity preview" className="space-y-4 rounded-xl border border-teal-200 bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 ref={heading} tabIndex={-1} className="text-lg font-semibold">Try your practice</h2><button type="button" onClick={onClose} className="rounded-lg border px-3 py-2">Back to editing</button></div>
    <p className="text-sm text-stone-600">Student rehearsal. No student attempt, progress or reward is saved. Return to your draft to make changes.</p>
    {current.error ? <div role="alert"><p>{current.error}</p><button type="button" onClick={() => setRetry(n => n + 1)} className="mt-2 underline">Retry preview</button></div> : !current.pack ? <p role="status">Loading your saved practice…</p> : current.pack.format === "multiple_choice" ? <BetaQuizPreview key={`${activityId}-${retry}`} pack={current.pack} /> : <Player key={`${activityId}-${retry}`} lessonId={`preview-${activityId}`} lessonTitle={current.pack.activity_name} screens={screens} mode="preview" />}
    {current.pack && !current.error && onReviewed ? <button type="button" onClick={onReviewed} className="rounded-lg border border-teal-700 px-4 py-2 font-semibold text-teal-900">I have checked this practice</button> : null}
  </section>;
}
