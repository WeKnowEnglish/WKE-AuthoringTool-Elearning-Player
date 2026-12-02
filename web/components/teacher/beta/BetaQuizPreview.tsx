"use client";

import { useMemo, useState } from "react";
import { McQuizView } from "@/components/lesson/interactions/McQuizView";
import { mcQuizPayloadSchema } from "@/lib/lesson-schemas";
import type { GamesMcQuizLessonPlayerPack } from "@/lib/activity-builder/games/mc-quiz";

/** Uses the existing lesson interaction; preview callbacks never record attempts or rewards. */
export function BetaQuizPreview({ pack, onFinish }: { pack: GamesMcQuizLessonPlayerPack; onFinish?: () => void }) {
  const [index, setIndex] = useState(0);
  const [passed, setPassed] = useState(false);
  const [finished, setFinished] = useState(false);
  const parsed = useMemo(() => mcQuizPayloadSchema.parse(pack.screens[index]), [pack, index]);
  if (finished) return (
    <div role="status" className="rounded-xl border border-teal-200 bg-teal-50 p-5">
      <h3 className="font-bold">Preview complete</h3>
      <p className="mt-2 text-sm">This was a rehearsal. No student attempt, score, or reward was saved.</p>
      <button type="button" onClick={() => { setIndex(0); setPassed(false); setFinished(false); }} className="mt-3 rounded-lg border bg-white px-3 py-2 text-sm font-semibold">Try again</button>
    </div>
  );
  return (
    <section aria-label="Student view preview" className="space-y-3 rounded-xl border bg-white p-4">
      <p className="text-sm font-semibold">Student view · question {index + 1} of {pack.screens.length}</p>
      <div className="relative h-[min(70dvh,34rem)] min-h-[24rem]">
      <McQuizView key={index} parsed={parsed} muted passed={passed} snappyCorrect
        controlsPlacement="stage-footer"
        onPass={() => setPassed(true)} onWrong={() => undefined}
        showBack={index > 0} onBack={() => { setIndex(index - 1); setPassed(false); }}
        onNext={() => {
          if (index + 1 === pack.screens.length) { setFinished(true); onFinish?.(); }
          else { setIndex(index + 1); setPassed(false); }
        }} />
      </div>
    </section>
  );
}
