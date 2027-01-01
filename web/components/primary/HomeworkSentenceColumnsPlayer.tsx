"use client";

import { useHomeworkAnswerDraft } from "@/lib/homework-local/use-homework-answer-draft";
import { acceptPrimaryRewardReceipt } from "@/lib/primary-player/client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SentenceColumnsPlayer } from "@/components/sentence-columns/SentenceColumnsPlayer";
import { HomeworkFinishPanel } from "@/components/primary/HomeworkPlayChrome";
import { recordSentenceColumnsHomeworkCompletion } from "@/lib/actions/class-homework";
import {
  toSentenceColumnsPlayable,
  validateSentenceColumnsDocument,
} from "@/lib/sentence-columns";

type Props = {
  homeworkId: string;
  studentId?: string;
  title: string;
  document: Record<string, unknown>;
  alreadyCompleted: boolean;
};

export function HomeworkSentenceColumnsPlayer(props: Props) {
  // Completion promises and recovered answers belong to one learner/assignment.
  return <HomeworkSentenceColumnsPlayerAttempt key={JSON.stringify([props.studentId, props.homeworkId])} {...props} />;
}

function HomeworkSentenceColumnsPlayerAttempt({
  homeworkId,
  studentId,
  title,
  document: rawDocument,
  alreadyCompleted,
}: Props) {
  const draft = useHomeworkAnswerDraft<"subject" | "action" | "extra">({ studentId, homeworkId, kind: "sentence_columns", completed: alreadyCompleted, allowedValues: ["subject", "action", "extra"] });
  const { finished, setFinished } = draft;
  const [retryNonce, setRetryNonce] = useState(0);
  const [completedAt, setCompletedAt] = useState<string | null>(
    alreadyCompleted ? "saved" : null,
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const recordedRef = useRef(alreadyCompleted);
  const inFlight = useRef<Promise<Awaited<ReturnType<typeof recordSentenceColumnsHomeworkCompletion>>> | null>(null);

  const view = useMemo(() => {
    try {
      const document = validateSentenceColumnsDocument(rawDocument);
      return {
        activity: toSentenceColumnsPlayable(document),
        error: null as string | null,
      };
    } catch (error) {
      return {
        activity: null,
        error:
          error instanceof Error
            ? error.message
            : "Could not open this sentence columns activity.",
      };
    }
  }, [rawDocument]);

  useEffect(() => {
    if (!draft.ready || !finished || (recordedRef.current && !inFlight.current)) return;
    let active = true;
    recordedRef.current = true;
    setSaving(true);
    setSaveError(null);
    const request = inFlight.current ??= recordSentenceColumnsHomeworkCompletion({ homeworkId });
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
        {view.error || "Sentence columns content is not available."}
      </p>
    );
  }

  if (finished || completedAt) {
    return (
      <HomeworkFinishPanel
        title="Nice work!"
        detail={`You finished ${title} (${view.activity.challenges.length} sentence${
          view.activity.challenges.length === 1 ? "" : "s"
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
    <div className="space-y-3">{draft.notice}<SentenceColumnsPlayer
      answers={draft.answers}
      onAnswersChange={draft.setAnswers}
      activity={view.activity}
      eyebrow="Homework · Sentence columns"
      onMastered={() => setFinished(true)}
    /></div>
  );
}
