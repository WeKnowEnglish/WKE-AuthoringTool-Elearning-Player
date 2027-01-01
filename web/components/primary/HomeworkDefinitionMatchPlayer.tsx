"use client";

import { useHomeworkAnswerDraft } from "@/lib/homework-local/use-homework-answer-draft";
import { acceptPrimaryRewardReceipt } from "@/lib/primary-player/client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DefinitionMatchPlayer } from "@/components/definition-match/DefinitionMatchPlayer";
import { HomeworkFinishPanel } from "@/components/primary/HomeworkPlayChrome";
import { recordDefinitionMatchHomeworkCompletion } from "@/lib/actions/class-homework";
import {
  toDefinitionMatchPlayable,
  validateDefinitionMatchDocument,
} from "@/lib/definition-match";

type Props = {
  homeworkId: string;
  studentId?: string;
  title: string;
  document: Record<string, unknown>;
  alreadyCompleted: boolean;
};

export function HomeworkDefinitionMatchPlayer(props: Props) {
  // Completion promises and recovered answers belong to one learner/assignment.
  return <HomeworkDefinitionMatchPlayerAttempt key={JSON.stringify([props.studentId, props.homeworkId])} {...props} />;
}

function HomeworkDefinitionMatchPlayerAttempt({
  homeworkId,
  studentId,
  title,
  document: rawDocument,
  alreadyCompleted,
}: Props) {
  const draft = useHomeworkAnswerDraft<string>({ studentId, homeworkId, kind: "definition_match", completed: alreadyCompleted });
  const { finished, setFinished } = draft;
  const [retryNonce, setRetryNonce] = useState(0);
  const [completedAt, setCompletedAt] = useState<string | null>(
    alreadyCompleted ? "saved" : null,
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const recordedRef = useRef(alreadyCompleted);
  const inFlight = useRef<Promise<Awaited<ReturnType<typeof recordDefinitionMatchHomeworkCompletion>>> | null>(null);

  const view = useMemo(() => {
    try {
      const document = validateDefinitionMatchDocument(rawDocument);
      return {
        activity: toDefinitionMatchPlayable(document),
        pairCount: document.pairs.length,
        error: null as string | null,
      };
    } catch (error) {
      return {
        activity: null,
        pairCount: 0,
        error:
          error instanceof Error
            ? error.message
            : "Could not open this definition match activity.",
      };
    }
  }, [rawDocument]);

  useEffect(() => {
    if (!draft.ready || !finished || (recordedRef.current && !inFlight.current)) return;
    let active = true;
    recordedRef.current = true;
    setSaving(true);
    setSaveError(null);
    const request = inFlight.current ??= recordDefinitionMatchHomeworkCompletion({ homeworkId });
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
        {view.error || "Definition match content is not available."}
      </p>
    );
  }

  if (finished || completedAt) {
    return (
      <HomeworkFinishPanel
        title="Nice work!"
        detail={`You finished ${title} (${view.pairCount} pair${
          view.pairCount === 1 ? "" : "s"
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
    <div className="space-y-3">{draft.notice}<DefinitionMatchPlayer
      answers={draft.answers}
      onAnswersChange={draft.setAnswers}
      activity={view.activity}
      eyebrow="Homework · Definition match"
      onMastered={() => setFinished(true)}
    /></div>
  );
}
