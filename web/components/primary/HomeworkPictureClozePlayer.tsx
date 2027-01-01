"use client";

import { useHomeworkAnswerDraft } from "@/lib/homework-local/use-homework-answer-draft";
import { acceptPrimaryRewardReceipt } from "@/lib/primary-player/client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PictureClozePlayer } from "@/components/picture-cloze/PictureClozePlayer";
import { HomeworkFinishPanel } from "@/components/primary/HomeworkPlayChrome";
import { recordPictureClozeHomeworkCompletion } from "@/lib/actions/class-homework";
import {
  toPictureClozePlayable,
  validatePictureClozeDocument,
} from "@/lib/picture-cloze";

type Props = {
  homeworkId: string;
  studentId?: string;
  title: string;
  document: Record<string, unknown>;
  alreadyCompleted: boolean;
  homeHref?: string;
};

export function HomeworkPictureClozePlayer(props: Props) {
  // Completion promises and recovered answers belong to one learner/assignment.
  return <HomeworkPictureClozePlayerAttempt key={JSON.stringify([props.studentId, props.homeworkId])} {...props} />;
}

function HomeworkPictureClozePlayerAttempt({
  homeworkId,
  studentId,
  title,
  document: rawDocument,
  alreadyCompleted,
  homeHref = "/primary",
}: Props) {
  const router = useRouter();
  const draft = useHomeworkAnswerDraft<string>({ studentId, homeworkId, kind: "picture_cloze", completed: alreadyCompleted });
  const { finished, setFinished } = draft;
  const [retryNonce, setRetryNonce] = useState(0);
  const [completedAt, setCompletedAt] = useState<string | null>(
    alreadyCompleted ? "saved" : null,
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const recordedRef = useRef(alreadyCompleted);
  const inFlight = useRef<Promise<Awaited<ReturnType<typeof recordPictureClozeHomeworkCompletion>>> | null>(null);

  const view = useMemo(() => {
    try {
      const document = validatePictureClozeDocument(rawDocument);
      return {
        activity: toPictureClozePlayable(document),
        error: null as string | null,
      };
    } catch (error) {
      return {
        activity: null,
        error:
          error instanceof Error ? error.message : "Could not open this picture cloze.",
      };
    }
  }, [rawDocument]);

  useEffect(() => {
    if (!draft.ready || !finished || (recordedRef.current && !inFlight.current)) return;
    let active = true;
    recordedRef.current = true;
    setSaving(true);
    setSaveError(null);
    const request = inFlight.current ??= recordPictureClozeHomeworkCompletion({ homeworkId });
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
      router.push(homeHref);
    }).catch(() => {
      if (!active) return;
      inFlight.current = null; recordedRef.current = false; setSaving(false);
      setSaveError("We couldn't confirm completion. Check your connection and try again.");
    });
    return () => { active = false; };
  // Draft callbacks use stable refs and only the explicit retry restarts a save.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.ready, retryNonce, finished, homeworkId, homeHref, router]);

  if (!draft.ready) return <p role="status">Opening your saved answers.</p>;

  if (view.error || !view.activity) {
    return (
      <p className="rounded-2xl border border-dashed border-[var(--pl-border)] bg-[var(--pl-card)] px-4 py-5 text-sm font-semibold text-[var(--pl-muted)]">
        {view.error || "Picture cloze content is not available."}
      </p>
    );
  }

  if ((finished || completedAt) && saveError) {
    return (
      <HomeworkFinishPanel
        title="Nice work!"
        detail={`You finished ${title} (${view.activity.items.length} picture${
          view.activity.items.length === 1 ? "" : "s"
        }).`}
        saving={saving}
        saved={false}
        saveError={saveError}
        retryLabel="Try again"
        primaryHref={homeHref}
        primaryLabel="Done"
        onRetry={() => {
          setRetryNonce(value => value + 1);
          setSaveError(null);
        }}
      />
    );
  }

  if (finished || completedAt) {
    return (
      <HomeworkFinishPanel
        title="Nice work!"
        detail={`You finished ${title}. Heading back home…`}
        saving={saving || Boolean(finished && !completedAt)}
        saved={Boolean(completedAt)}
        saveError={null}
        retryLabel="Stay here"
        primaryHref={homeHref}
        primaryLabel="Done"
        onRetry={() => {
          setRetryNonce(value => value + 1);
        }}
      />
    );
  }

  return (
    <div className="space-y-3">{draft.notice}<PictureClozePlayer
      answers={draft.answers}
      onAnswersChange={draft.setAnswers}
      activity={view.activity}
      eyebrow="Homework · Picture cloze"
      doneLabel="Done"
      onMastered={() => setFinished(true)}
    /></div>
  );
}
