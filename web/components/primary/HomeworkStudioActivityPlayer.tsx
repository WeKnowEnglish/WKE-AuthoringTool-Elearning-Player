"use client";

import { useHomeworkAnswerDraft } from "@/lib/homework-local/use-homework-answer-draft";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HomeworkFinishPanel } from "@/components/primary/HomeworkPlayChrome";
import { recordStudioActivityHomeworkCompletion } from "@/lib/actions/class-homework";
import type { HomeworkStudioFormat } from "@/lib/class-homework/types";
import { parseLearningTrackLessonPlayerPack } from "@/lib/learning-tracks/parse-track-pack";
import { spacePackToLessonScreens } from "@/lib/teacher-space/pack-to-screens";
import { acceptPrimaryRewardReceipt } from "@/lib/primary-player/client";

const PracticeTrackPlayer = dynamic(
  () =>
    import("@/components/practice/PracticeTrackPlayer").then((module) => ({
      default: module.PracticeTrackPlayer,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-[var(--pl-border)] bg-[var(--pl-card)] px-4 py-8 text-center text-sm font-semibold text-[var(--pl-muted)]">
        Loading activity…
      </div>
    ),
  },
);

const LessonPlayer = dynamic(
  () =>
    import("@/components/lesson/LessonPlayer").then((module) => ({
      default: module.LessonPlayer,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-[var(--pl-border)] bg-[var(--pl-card)] px-4 py-8 text-center text-sm font-semibold text-[var(--pl-muted)]">
        Loading activity…
      </div>
    ),
  },
);

type Props = {
  homeworkId: string;
  studentId?: string;
  activityId: string;
  format: HomeworkStudioFormat;
  title: string;
  pack: Record<string, unknown>;
  alreadyCompleted: boolean;
};

export function HomeworkStudioActivityPlayer(props: Props) {
  // Completion promises and recovered answers belong to one learner/assignment.
  return <HomeworkStudioActivityPlayerAttempt key={JSON.stringify([props.studentId, props.homeworkId, props.format, props.activityId])} {...props} />;
}

function HomeworkStudioActivityPlayerAttempt({
  homeworkId,
  studentId,
  activityId,
  format,
  title,
  pack,
  alreadyCompleted,
}: Props) {
  const draft = useHomeworkAnswerDraft({ studentId, homeworkId, kind: "studio:" + format, completed: alreadyCompleted });
  const { finished, setFinished, setAnswers } = draft;
  const [retryNonce, setRetryNonce] = useState(0);
  const screenAnswers = useMemo(() => Object.fromEntries(Object.entries(draft.answers).filter(([key]) => key.startsWith("screen:")).map(([key, value]) => {
    try { const parsed = JSON.parse(value); return [key.slice(7), Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === "string"))]; }
    catch { return [key.slice(7), {}]; }
  })), [draft.answers]);
  const changeScreenAnswers = useCallback((screenId: string, answers: Record<string, string>) => setAnswers(previous => ({ ...previous, ["screen:" + screenId]: JSON.stringify(answers) })), [setAnswers]);
  const changeCursor = useCallback((index: number) => setAnswers(previous => previous.cursor === String(index) ? previous : { ...previous, cursor: String(index) }), [setAnswers]);
  const [playKey] = useState(0);
  const [completedAt, setCompletedAt] = useState<string | null>(
    alreadyCompleted ? "saved" : null,
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const recordedRef = useRef(alreadyCompleted);
  const inFlight = useRef<Promise<Awaited<ReturnType<typeof recordStudioActivityHomeworkCompletion>>> | null>(null);

  const learningTrackPack = useMemo(() => {
    if (format !== "learning_track") return null;
    try {
      return parseLearningTrackLessonPlayerPack(pack);
    } catch {
      return null;
    }
  }, [format, pack]);

  const view = useMemo(() => {
    if (format === "learning_track") {
      return { data: null, error: learningTrackPack ? null : "Could not open this learning track." };
    }
    try {
      return {
        data: spacePackToLessonScreens(format, pack, activityId),
        error: null as string | null,
      };
    } catch (error) {
      return {
        data: null,
        error: error instanceof Error ? error.message : "Could not open this activity.",
      };
    }
  }, [activityId, format, learningTrackPack, pack]);

  useEffect(() => {
    if (!draft.ready || format === "learning_track" || !finished || (recordedRef.current && !inFlight.current)) return;
    let active = true;
    recordedRef.current = true;
    setSaving(true);
    setSaveError(null);
    const request = inFlight.current ??= recordStudioActivityHomeworkCompletion({ homeworkId });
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
    }).catch(() => { if (active) { inFlight.current = null; recordedRef.current = false; setSaving(false); setSaveError("We couldn't confirm completion. Check your connection and try again."); } });
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.ready, retryNonce, finished, format, homeworkId]);

  if (!draft.ready) return <p role="status">Opening your saved activity.</p>;

  if (format === "learning_track" && learningTrackPack) {
    return (
      <PracticeTrackPlayer
        key={playKey}
        pack={learningTrackPack}
        lessonId={`space-track-${activityId}`}
        mode="student"
        homeworkId={homeworkId}
        activityId={activityId}
        title={title}
        alreadyCompleted={alreadyCompleted}
      />
    );
  }

  if (view.error || !view.data) {
    return (
      <p className="rounded-2xl border border-dashed border-[var(--pl-border)] bg-[var(--pl-card)] px-4 py-5 text-sm font-semibold text-[var(--pl-muted)]">
        {view.error || "Activity content is not available."}
      </p>
    );
  }

  if (finished) {
    return (
      <HomeworkFinishPanel
        title="Nice work!"
        detail={`You finished ${title} (${view.data.screens.length} screen${
          view.data.screens.length === 1 ? "" : "s"
        }).`}
        saving={saving}
        saved={Boolean(completedAt)}
        saveError={saveError}
        retryLabel="Try again"
        onRetry={() => {
          setRetryNonce(value => value + 1);
        }}
      />
    );
  }

  return (
    <div className="space-y-3">
      {draft.notice}
      {alreadyCompleted || completedAt ? (
        <p className="rounded-2xl border border-[var(--pl-success)]/30 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
          You already finished this homework. You can still practice again.
        </p>
      ) : null}

      <div className="min-h-[min(70dvh,560px)] overflow-hidden rounded-2xl border border-[var(--pl-border)] bg-white">
        <LessonPlayer
          key={playKey}
          lessonId={view.data.lessonId}
          lessonTitle={view.data.lessonTitle || title}
          screens={view.data.screens}
          initialScreenIndex={Math.max(0, Number(draft.answers.cursor) || 0)}
          onScreenIndexChange={changeCursor}
          homeworkInputDraft={{ answers: screenAnswers, onChange: changeScreenAnswers }}
          mode="preview"
          previewAudience="published"
          immersiveLayout
          onPreviewComplete={() => setFinished(true)}
        />
      </div>
    </div>
  );
}
