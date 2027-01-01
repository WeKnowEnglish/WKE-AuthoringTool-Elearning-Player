"use client";

import { useHomeworkAnswerDraft } from "@/lib/homework-local/use-homework-answer-draft";
import { acceptPrimaryRewardReceipt } from "@/lib/primary-player/client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WordAnnotationPlayer } from "@/components/word-annotation/WordAnnotationPlayer";
import { HomeworkFinishPanel } from "@/components/primary/HomeworkPlayChrome";
import { recordWordAnnotationHomeworkCompletion } from "@/lib/actions/class-homework";
import {
  countWordAnnotationTargets,
  toWordAnnotationPlayable,
  validateWordAnnotationDocument,
} from "@/lib/word-annotation";

type Props = {
  homeworkId: string;
  studentId?: string;
  title: string;
  document: Record<string, unknown>;
  alreadyCompleted: boolean;
};

export function HomeworkWordAnnotationPlayer(props: Props) {
  // Completion promises and recovered answers belong to one learner/assignment.
  return <HomeworkWordAnnotationPlayerAttempt key={JSON.stringify([props.studentId, props.homeworkId])} {...props} />;
}

function HomeworkWordAnnotationPlayerAttempt({
  homeworkId,
  studentId,
  title,
  document: rawDocument,
  alreadyCompleted,
}: Props) {
  const draft = useHomeworkAnswerDraft<"adjective" | "adverb">({ studentId, homeworkId, kind: "word_annotation", completed: alreadyCompleted, allowedValues: ["adjective", "adverb"] });
  const { finished, setFinished } = draft;
  const [retryNonce, setRetryNonce] = useState(0);
  const [completedAt, setCompletedAt] = useState<string | null>(
    alreadyCompleted ? "saved" : null,
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const recordedRef = useRef(alreadyCompleted);
  const inFlight = useRef<Promise<Awaited<ReturnType<typeof recordWordAnnotationHomeworkCompletion>>> | null>(null);

  const view = useMemo(() => {
    try {
      const document = validateWordAnnotationDocument(rawDocument);
      return {
        activity: toWordAnnotationPlayable(document),
        targetCount: countWordAnnotationTargets(document.sentences),
        error: null as string | null,
      };
    } catch (error) {
      return {
        activity: null,
        targetCount: 0,
        error:
          error instanceof Error
            ? error.message
            : "Could not open this word annotation activity.",
      };
    }
  }, [rawDocument]);

  useEffect(() => {
    if (!draft.ready || !finished || (recordedRef.current && !inFlight.current)) return;
    let active = true;
    recordedRef.current = true;
    setSaving(true);
    setSaveError(null);
    const request = inFlight.current ??= recordWordAnnotationHomeworkCompletion({ homeworkId });
    void request.then((result) => {
      if (!active) return;
      setSaving(false);
      if (!result.ok) {
        inFlight.current = null;
        recordedRef.current = false;
        setSaveError(result.error);
        return;
      }
      inFlight.current = null;
      draft.confirmCompletion();
      setCompletedAt(result.finishedAt);
      if (result.rewardReceipt) acceptPrimaryRewardReceipt(result.rewardReceipt);
    }).catch(() => {
      if (!active) return;
      inFlight.current = null; recordedRef.current = false; setSaving(false);
      setSaveError("We couldn't confirm completion. Check your connection and try again.");
    });
    return () => { active = false; };
  // Draft callbacks use stable refs and only the explicit retry restarts a save.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.ready, retryNonce, finished, homeworkId]);

  if (!draft.ready) return <p role="status">Opening your saved answers.</p>;

  if (view.error || !view.activity) {
    return (
      <p className="rounded-2xl border border-dashed border-[var(--pl-border)] bg-[var(--pl-card)] px-4 py-5 text-sm font-semibold text-[var(--pl-muted)]">
        {view.error || "Word annotation content is not available."}
      </p>
    );
  }

  if (finished || completedAt) {
    return (
      <HomeworkFinishPanel
        title="Nice work!"
        detail={`You finished ${title} (${view.targetCount} target${
          view.targetCount === 1 ? "" : "s"
        }).`}
        saving={saving}
        saved={Boolean(completedAt)}
        saveError={saveError}
        retryLabel="Try again"
        onRetry={() => {
          setRetryNonce(value => value + 1);
          setSaveError(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-3">{draft.notice}<WordAnnotationPlayer
      answers={draft.answers}
      onAnswersChange={draft.setAnswers}
      activity={view.activity}
      eyebrow="Homework · Word annotation"
      onMastered={() => setFinished(true)}
    /></div>
  );
}
