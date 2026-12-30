"use client";

import { mediaUrl } from "@/lib/media/public-media-url";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check, Volume2 } from "lucide-react";
import { HomeworkCollectionPlayer } from "@/components/homework/HomeworkCollectionPlayer";
import { HomeworkTemplateOnePilot } from "@/components/pilots/HomeworkTemplateOnePilot";
import { SecondaryHomeworkOneShell } from "@/components/secondary/SecondaryHomeworkOneShell";
import { HomeworkFinishPanel } from "@/components/primary/HomeworkPlayChrome";
import { saveHomeworkCollectionAttempt } from "@/lib/actions/homework-collection-attempt";
import { finalizeHomeworkTemplateSubmission } from "@/lib/actions/homework-template-submission";
import {
  recordHomeworkFinalizationOutcome,
  recordHomeworkFinalizationStarted,
} from "@/lib/homework-finalization/diagnostics";
import type { GradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";
import type { HomeworkCollectionAttempt } from "@/lib/homework-collections";
import type { HomeworkTemplatePartSnapshot, HomeworkTemplateSubmission } from "@/lib/homework-templates/homework-template-submission";
import type { AssessmentSpeakingRecording } from "@/lib/assessment";
import {
  resolveGradedTrack,
  type GradedTrackSegment,
} from "@/lib/graded-tracks";
import { acceptPrimaryRewardReceipt } from "@/lib/primary-player/client";
import { CreativePresentationViewer } from "@/components/homework/CreativePresentationViewer";
import { MiniPlayViewer } from "@/components/homework/MiniPlayViewer";
import { StudentActionFailureNotice } from "@/components/homework/StudentActionFailureNotice";
import { useStudentActionAuthFailure } from "@/lib/auth/use-student-action-auth-failure";

import { unsavedTemplateDeviceParts, unfinishedGradedTemplateParts } from "@/lib/homework-templates/template-progress";
import { applyCollectionConflicts, clearCollectionDraft, collectionResponsesFromAttempt, readCollectionDraft, restoreCollectionDraft, writeCollectionDraft, type CollectionConflict, type CollectionResponses } from "@/lib/homework-collections/draft-storage";

type Props = {
  freeze: GradedTrackFreezeDocument;
  homeworkId?: string;
  studentId?: string;
  alreadyCompleted?: boolean;
  mode?: "student" | "authoring-preview";
  focusPartId?: string | null;
  initialCollectionAttempt?: HomeworkCollectionAttempt | null;
  initialTemplateSubmission?: HomeworkTemplateSubmission | null;
  initialSpeakingRecordings?: readonly AssessmentSpeakingRecording[];
  homeHref?: string;
};

function gradingBadge(policy: GradedTrackSegment["gradingPolicy"]) {
  if (policy === "teacher_review") {
    return {
      label: "Teacher review",
      className: "bg-violet-100 text-violet-800",
    };
  }
  if (policy === "completion") {
    return {
      label: "Completion",
      className: "bg-sky-100 text-sky-800",
    };
  }
  if (policy === "automatic") {
    return {
      label: "Auto-graded",
      className: "bg-emerald-100 text-emerald-800",
    };
  }
  return {
    label: "Practice",
    className: "bg-stone-100 text-stone-700",
  };
}

function SegmentHeader({
  segment,
  index,
  total,
  accentClass,
}: {
  segment: GradedTrackSegment;
  index: number;
  total: number;
  accentClass: string;
}) {
  const badge = gradingBadge(segment.gradingPolicy);
  return (
    <header>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`text-xs font-extrabold uppercase tracking-wide ${accentClass}`}>
          Activity {index + 1} of {total}
        </p>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${badge.className}`}
        >
          {badge.label}
        </span>
      </div>
      <h2 className="mt-2 text-2xl font-extrabold text-stone-900">
        {segment.label}
      </h2>
    </header>
  );
}

function playerTheme(theme: GradedTrackFreezeDocument["design"]["theme"]) {
  if (theme === "navy") {
    return {
      page: "bg-slate-100",
      accent: "text-slate-700",
      active: "border-slate-800 bg-slate-800 text-white",
      action: "bg-slate-800 text-white",
    };
  }
  if (theme === "warm") {
    return {
      page: "bg-amber-50",
      accent: "text-amber-800",
      active: "border-amber-800 bg-amber-800 text-white",
      action: "bg-amber-800 text-white",
    };
  }
  return {
    page: "bg-stone-50",
    accent: "text-teal-700",
    active: "border-teal-700 bg-teal-700 text-white",
    action: "bg-teal-700 text-white",
  };
}

export function GradedTrackPlayer({
  freeze,
  homeworkId,
  studentId,
  alreadyCompleted = false,
  mode = "student",
  focusPartId = null,
  initialCollectionAttempt = null,
  initialTemplateSubmission = null,
  initialSpeakingRecordings = [],
  homeHref,
}: Props) {
  const authoringPreview = mode === "authoring-preview";
  const theme = playerTheme(freeze.design.theme);
  const resolved = useMemo(() => resolveGradedTrack(freeze), [freeze]);
  const { segments } = resolved;
  const hasCollectionSegments = segments.some(
    (segment) => segment.type === "collection",
  );
  const hasTemplateSegments = segments.some(
    (segment) => segment.type !== "collection",
  );

  const unsavedTemplateParts = useRef(new Set<string>());
  const markTemplateDirty = (partId: string) => { unsavedTemplateParts.current.add(partId); };
  const [templatePending, setTemplatePending] = useState(false);
  const [templateSnapshots, setTemplateSnapshots] = useState(initialTemplateSubmission?.content.parts ?? {});
  const registerTemplateSave = (partId: string, snapshot: HomeworkTemplatePartSnapshot) => {
    unsavedTemplateParts.current.delete(partId);
    setTemplateSnapshots((current) => ({ ...current, [partId]: snapshot }));
    setNotice(null);
  };
  const [activeIndex, setActiveIndex] = useState(() => {
    const focusIndex = focusPartId
      ? segments.findIndex((segment) => segment.partId === focusPartId)
      : -1;
    if (focusIndex >= 0) return focusIndex;
    if (authoringPreview || alreadyCompleted || initialCollectionAttempt?.status === "submitted") return 0;
    // If there is no device cursor on a new device, pick the first activity
    // without recorded evidence rather than sending the student to the start.
    if (initialCollectionAttempt || initialTemplateSubmission) {
      const missingTemplates = new Set(unfinishedGradedTemplateParts(freeze, initialTemplateSubmission?.content.parts ?? {}).map((part) => part.id));
      const incomplete = segments.findIndex((entry) => {
        if (entry.type !== "collection") return missingTemplates.has(entry.partId);
        const part = initialCollectionAttempt?.content.parts[entry.partId];
        return !part || !part.itemCount || part.answered < part.itemCount;
      });
      return incomplete >= 0 ? incomplete : Math.max(0, segments.length - 1);
    }
    return 0;
  });
  const [collectionResponses, setCollectionResponses] =
    useState<CollectionResponses>(() =>
      collectionResponsesFromAttempt(initialCollectionAttempt),
    );
  const collectionResponsesRef = useRef(collectionResponses);
  const serverBaseline = useRef(collectionResponses);
  const serverRevision = useRef(initialCollectionAttempt?.updatedAt ?? null);
  const [refreshRequired, setRefreshRequired] = useState(false);
  const activePartRef = useRef<string | null>(segments[activeIndex]?.partId ?? null);
  const storageEnabled = !authoringPreview && !!homeworkId && !!studentId && hasCollectionSegments;
  const [draftReady, setDraftReady] = useState(!storageEnabled);
  const [localState, setLocalState] = useState<"none" | "kept" | "unavailable">("none");
  const [conflicts, setConflicts] = useState<CollectionConflict[]>([]);
  const pendingRef = useRef(false);
  const [retryIntent, setRetryIntent] = useState<{ submit: boolean; nextIndex?: number } | null>(null);
  const [speakingRecordings, setSpeakingRecordings] = useState<
    AssessmentSpeakingRecording[]
  >(() => [...initialSpeakingRecordings]);
  const [finished, setFinished] = useState(alreadyCompleted || initialCollectionAttempt?.status === "submitted");
  const [submitted, setSubmitted] = useState(alreadyCompleted || initialCollectionAttempt?.status === "submitted");
  const [draftSaved, setDraftSaved] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { authFailure, captureAuthFailure, clearAuthFailure } =
    useStudentActionAuthFailure();
  const [pending, startTransition] = useTransition();
  const closedRef = useRef(submitted);
  const restoredIdentity = useRef<string | null>(null);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  // This route keys the player by student+assignment. A server-action
  // revalidation must not replace new edits while the player stays mounted.
  useEffect(() => {
    if (!storageEnabled || !studentId || !homeworkId) return;
    const identity = studentId + ":" + homeworkId;
    if (restoredIdentity.current === identity) return;
    const timer = window.setTimeout(() => {
      restoredIdentity.current = identity;
      if (closedRef.current) {
        clearCollectionDraft(studentId, homeworkId);
        setDraftReady(true);
        return;
      }
      const local = readCollectionDraft(studentId, homeworkId);
      if (local) {
        const restored = restoreCollectionDraft(serverBaseline.current, local, new Set(freeze.collectionDocument?.parts.map((part) => part.id)));
        collectionResponsesRef.current = restored.responses;
        setCollectionResponses(restored.responses);
        setConflicts(restored.conflicts);
        if (restored.dirty || restored.conflicts.length) setLocalState("kept");
        const resumeIndex = segments.findIndex((entry) => entry.partId === local.activePartId);
        if (resumeIndex >= 0) {
          activePartRef.current = segments[resumeIndex]!.partId;
          setActiveIndex(resumeIndex);
        }
      }
      setDraftReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageEnabled, studentId, homeworkId, freeze.collectionDocument, segments]);

  const keepOnDevice = (responses = collectionResponsesRef.current, activePartId = activePartRef.current) => {
    if (!mounted.current || !storageEnabled || !studentId || !homeworkId || closedRef.current) return false;
    const ok = writeCollectionDraft(studentId, homeworkId, { version: 1, base: serverBaseline.current, responses, activePartId });
    setLocalState(ok ? "kept" : "unavailable");
    return ok;
  };

  const updateCollectionResponses = (update: (current: CollectionResponses) => CollectionResponses) => {
    if (closedRef.current || conflicts.length) return;
    const next = update(collectionResponsesRef.current);
    collectionResponsesRef.current = next;
    setCollectionResponses(next);
    keepOnDevice(next);
    setDraftSaved(false);
    setRetryIntent(null);
    setNotice(null);
    clearAuthFailure();
  };

  const resolveConflicts = (useDevice: boolean) => {
    const next = useDevice ? applyCollectionConflicts(collectionResponsesRef.current, conflicts) : collectionResponsesRef.current;
    collectionResponsesRef.current = next;
    setCollectionResponses(next);
    keepOnDevice(next);
    setConflicts([]);
  };


  const creativeParts =
    freeze.collectionDocument?.parts.filter(
      (part) => part.kind === "creative_presentation",
    ) ?? [];

  const displayIndex =
    authoringPreview && focusPartId
      ? Math.max(
          0,
          segments.findIndex((segment) => segment.partId === focusPartId),
        )
      : activeIndex;
  const segment = segments[displayIndex] ?? segments[0];
  if (!segment) {
    return (
      <p className="rounded-xl border border-dashed border-stone-300 px-4 py-5 text-sm font-semibold text-stone-600">
        This graded track has no activities yet.
      </p>
    );
  }

  const saveCollectionDraft = async (submit: boolean) => {
    if (!homeworkId || !freeze.collectionDocument) return { ok: true as const };
    const sentResponses = collectionResponsesRef.current;
    if (submit) recordHomeworkFinalizationStarted(homeworkId, "graded_track");
    const result = await saveHomeworkCollectionAttempt({
      homeworkId,
      responses: sentResponses,
      submit,
      expectedUpdatedAt: serverRevision.current,
    });
    if (submit) recordHomeworkFinalizationOutcome(homeworkId, "graded_track", result);
    if (!mounted.current || !result.ok) return result;
    if (result.rewardReceipt) acceptPrimaryRewardReceipt(result.rewardReceipt);
    const authoritative = collectionResponsesFromAttempt(result.attempt);
    const editedWhileSaving = collectionResponsesRef.current !== sentResponses;
    serverRevision.current = result.attempt.updatedAt;
    serverBaseline.current = authoritative;
    if (!editedWhileSaving || result.attempt.status === "submitted") {
      collectionResponsesRef.current = authoritative;
      setCollectionResponses(authoritative);
    }
    if (result.attempt.status === "submitted") {
      closedRef.current = true;
      if (studentId) clearCollectionDraft(studentId, homeworkId);
      setLocalState("none");
      setSubmitted(true);
      setFinished(true);
    }
    return { ...result, editedWhileSaving };
  };

  const handleNavigate = (nextIndex: number) => {
    if (pendingRef.current || templatePending || conflicts.length || refreshRequired) return;
    if (authoringPreview || closedRef.current || !hasCollectionSegments || !homeworkId) {
      activePartRef.current = segments[nextIndex]?.partId ?? null;
      setActiveIndex(nextIndex);
      return;
    }
    pendingRef.current = true;
    setNotice(null);
    setRetryIntent(null);
    clearAuthFailure();
    keepOnDevice();
    startTransition(async () => {
      try {
        const result = await saveCollectionDraft(false);
        if (!mounted.current) return;
        if (!result.ok) {
          if ("staleDraft" in result && result.staleDraft) { setRefreshRequired(true); setNotice(result.error); return; }
          setRetryIntent({ submit: false, nextIndex });
          if (captureAuthFailure(result, "save_graded_track_draft")) return;
          setNotice(result.error);
          return;
        }
        if (closedRef.current) return;
        activePartRef.current = segments[nextIndex]?.partId ?? null;
        setActiveIndex(nextIndex);
        keepOnDevice();
        setDraftSaved(!("editedWhileSaving" in result && result.editedWhileSaving));
      } catch {
        setRetryIntent({ submit: false, nextIndex });
        setNotice("We couldn't save to your teacher. Check your connection and try again.");
      } finally {
        pendingRef.current = false;
      }
    });
  };

  const handleFinalSubmit = () => {
    if (authoringPreview || closedRef.current || pendingRef.current || templatePending || conflicts.length || refreshRequired) return;
    if (studentId && homeworkId) {
      const templateParts = freeze.parts.map(part => ({ id: freeze.level === "primary" ? part.sectionId : part.id, label: part.label }));
      const stored = unsavedTemplateDeviceParts(studentId, homeworkId, templateParts, templateSnapshots, freeze.level);
      const changed = templateParts.filter(part => unsavedTemplateParts.current.has(part.id) || stored.some(saved => saved.id === part.id));
      if (changed.length) { setNotice("Save this activity before submitting: " + changed.map(part => part.label).join(", ")); return; }
    }

    const missingPart = unfinishedGradedTemplateParts(freeze, templateSnapshots)[0];
    if (missingPart) { setNotice("Save this activity before submitting: " + missingPart.label); return; }
    pendingRef.current = true;
    setNotice(null);
    setRetryIntent(null);
    clearAuthFailure();
    keepOnDevice();
    startTransition(async () => {
      try {
        if (hasCollectionSegments && homeworkId) {
          const collectionResult = await saveCollectionDraft(true);
          if (!mounted.current) return;
          if (!collectionResult.ok) {
            if ("staleDraft" in collectionResult && collectionResult.staleDraft) { setRefreshRequired(true); setNotice(collectionResult.error); return; }
            setRetryIntent({ submit: true });
            if (captureAuthFailure(collectionResult, "submit_graded_track_collection")) return;
            setNotice(collectionResult.error);
            return;
          }
        }
        if (hasTemplateSegments && !hasCollectionSegments && homeworkId) {
          recordHomeworkFinalizationStarted(homeworkId, "graded_track");
          const completion = await finalizeHomeworkTemplateSubmission({ homeworkId });
          recordHomeworkFinalizationOutcome(homeworkId, "graded_track", completion);
          if (!completion.ok) {
            setRetryIntent({ submit: true });
            if (captureAuthFailure(completion, "complete_graded_track")) return;
            setNotice(completion.error);
            return;
          }
          if (completion.receipt.rewardReceipt) acceptPrimaryRewardReceipt(completion.receipt.rewardReceipt);
        }
        closedRef.current = true;
        if (mounted.current && studentId && homeworkId) clearCollectionDraft(studentId, homeworkId);
        setLocalState("none");
        setSubmitted(true);
        setFinished(true);
      } catch {
        setRetryIntent({ submit: true });
        setNotice("We couldn't confirm submission. Check your connection and try again.");
      } finally {
        pendingRef.current = false;
      }
    });
  };

  const retrySave = () => {
    if (retryIntent?.submit) handleFinalSubmit();
    else if (retryIntent?.nextIndex !== undefined) handleNavigate(retryIntent.nextIndex);
  };

  if (!draftReady) return <p role="status" className="rounded-xl bg-white p-4 text-sm font-semibold text-stone-700">Opening your saved work.</p>;

  if (finished) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-5 p-3 sm:p-5">
        <HomeworkFinishPanel
          title="Homework submitted"
          detail="Your work was saved. Your teacher can now review it."
          saving={pending}
          saved
          saveError={notice}
          retryLabel="Review activities"
          onRetry={() => setFinished(false)}
        />
        {creativeParts.map((part) => (
          <section key={part.id} className="space-y-2">
            <h2 className="text-lg font-extrabold text-stone-950">Your finished VLOG plan</h2>
            <CreativePresentationViewer
              part={part}
              answers={collectionResponses[part.id]?.answers ?? {}}
            />
          </section>
        ))}
        {freeze.collectionDocument?.parts.filter((part) => part.kind === "mini_play").map((part) => <MiniPlayViewer key={part.id} part={part} answers={collectionResponses[part.id]?.answers ?? {}} />)}
        {freeze.collectionDocument?.parts.some((part) => part.kind === "mini_play") ? <section className="rounded-2xl border border-violet-200 bg-white p-4" aria-label="Teacher feedback">
          <h2 className="text-lg font-extrabold text-violet-950">Teacher feedback</h2>
          {initialCollectionAttempt?.review ? <div className="mt-3 space-y-3">
            {freeze.collectionDocument.parts.filter((part) => part.kind === "mini_play").map((part) => {
              const review = initialCollectionAttempt.review?.parts[part.id];
              return <div key={part.id}><h3 className="font-bold text-stone-900">{part.title}</h3>{review ? <><p className="mt-1 font-semibold text-violet-800">{review.score} / {review.maxScore} points</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-stone-700">{review.feedback || "Your teacher has reviewed this play."}</p></> : <p className="mt-1 text-sm text-stone-600">Waiting for your teacher to review this play.</p>}</div>;
            })}
            {initialCollectionAttempt.review.feedback ? <p className="whitespace-pre-wrap text-sm leading-6 text-stone-700">{initialCollectionAttempt.review.feedback}</p> : null}
          </div> : <p className="mt-2 text-sm text-stone-600">Waiting for your teacher. Open this homework again later to read their feedback.</p>}
        </section> : null}
      </div>
    );
  }

  const missingTemplateIds = new Set(unfinishedGradedTemplateParts(freeze, templateSnapshots).map((part) => part.id));
  const primaryDocument =
    freeze.level === "primary" ? freeze.primaryDocument : undefined;
  const secondaryDocument =
    freeze.level === "secondary" ? freeze.secondaryDocument : undefined;

  const speakSupport = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const text = [
      freeze.title,
      freeze.description,
      freeze.instructions,
      freeze.support.learnerMessage,
      freeze.support.vocabularySupport,
    ]
      .filter((entry) => entry.trim())
      .join(". ");
    if (!text) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  return (
    <div className={`min-h-full ${theme.page}`}>
      <div
        className={`mx-auto w-full space-y-4 p-3 sm:p-5 ${
          freeze.design.contentWidth === "wide" ? "max-w-6xl" : "max-w-4xl"
        }`}
      >
      {alreadyCompleted && !authoringPreview ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
          This homework is already complete. You can still review your work.
        </p>
      ) : null}

      {(freeze.coverImageUrl ||
        freeze.topic ||
        freeze.description ||
        freeze.instructions ||
        freeze.support.learnerMessage) ? (
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {freeze.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- frozen teacher-selected asset URL
            <img
              src={mediaUrl(freeze.coverImageUrl)}
              alt=""
              className="max-h-56 w-full object-cover"
            />
          ) : null}
          <div className="p-4 sm:p-5">
            {freeze.topic ? (
              <p className={`text-xs font-extrabold uppercase tracking-wide ${theme.accent}`}>
                {freeze.topic}
              </p>
            ) : null}
            <h1 className="mt-1 text-2xl font-black text-stone-950">{freeze.title}</h1>
            {freeze.description ? (
              <p className="mt-2 text-sm font-semibold leading-6 text-stone-600">
                {freeze.description}
              </p>
            ) : null}
            {freeze.instructions ? (
              <p className="mt-3 rounded-xl bg-stone-100 px-3 py-2.5 text-sm font-semibold leading-6 text-stone-800">
                {freeze.instructions}
              </p>
            ) : null}
            {freeze.support.learnerMessage ? (
              <p className="mt-3 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-sm font-semibold leading-6 text-sky-950">
                {freeze.support.learnerMessage}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {freeze.support.vocabularySupport ? (
                <details className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm">
                  <summary className="cursor-pointer font-bold text-stone-800">
                    Vocabulary help
                  </summary>
                  <p className="mt-2 whitespace-pre-line font-semibold leading-6 text-stone-600">
                    {freeze.support.vocabularySupport}
                  </p>
                </details>
              ) : null}
              {freeze.support.readDirectionsAloud ? (
                <button
                  type="button"
                  onClick={speakSupport}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800"
                >
                  <Volume2 className="h-4 w-4" />
                  Read directions aloud
                </button>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <nav
        className="flex gap-1 overflow-x-auto pb-1"
        aria-label="Graded track activities"
      >
        {segments.map((entry, index) => {
          const answered =
            entry.type === "collection"
              ? Object.values(collectionResponses[entry.partId]?.answers ?? {}).filter(
                  Boolean,
                ).length > 0
              : !missingTemplateIds.has(entry.partId);
          return (
            <button
              key={entry.partId}
              type="button"
              disabled={pending || templatePending || conflicts.length > 0 || refreshRequired}
              onClick={() => handleNavigate(index)}
              aria-label={`Activity ${index + 1}: ${entry.label}`}
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold ${
                index === displayIndex
                  ? theme.active
                  : "border-stone-200 bg-white text-stone-700"
              }`}
            >
              {answered ? <Check className="h-3.5 w-3.5" /> : null}
              {freeze.design.progressStyle === "numbers"
                ? index + 1
                : `${index + 1}. ${entry.label}`}
            </button>
          );
        })}
      </nav>

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
        <SegmentHeader
          segment={segment}
          index={displayIndex}
          total={segments.length}
          accentClass={theme.accent}
        />

        <fieldset disabled={pending || submitted || conflicts.length > 0} className="mt-6 min-w-0">
          {segment.type === "collection" ? (
            <HomeworkCollectionPlayer
              studentId={studentId}
              document={{ version: 1, parts: [segment.part] }}
              homeworkId={homeworkId}
              initialAttempt={initialCollectionAttempt}
              alreadyCompleted={submitted}
              mode={mode}
              focusPartId={segment.partId}
              segmentMode
              responses={collectionResponses}
              onResponsesChange={updateCollectionResponses}
              speakingRecordings={speakingRecordings}
              onSpeakingRecordingSaved={(recording) => {
                setSpeakingRecordings((current) => {
                  const without = current.filter(
                    (entry) =>
                      !(
                        entry.partId === recording.partId &&
                        entry.responseId === recording.responseId
                      ),
                  );
                  return [...without, recording];
                });
              }}
            />
          ) : null}

          {segment.type === "primary_template" && primaryDocument ? (
            <HomeworkTemplateOnePilot
              key={segment.partId}
              homeworkId={homeworkId}
              studentId={studentId}
              initialSubmission={initialTemplateSubmission}
              initialSavedParts={templateSnapshots}
              onPartSaved={registerTemplateSave}
              onPartDirty={markTemplateDirty}
              onPartPending={setTemplatePending}
              alreadyCompleted={submitted}
              homeHref={homeHref}
              document={{
                ...primaryDocument,
                sections: [segment.section],
              }}
              mode={mode}
              focusSectionId={segment.sectionId}
              segmentMode
              deferOverallCompletion
            />
          ) : null}

          {segment.type === "secondary_template" && secondaryDocument ? (
            <SecondaryHomeworkOneShell
              studentId={studentId}
              key={segment.partId}
              homeworkId={homeworkId}
              initialSavedParts={templateSnapshots}
              onPartSaved={registerTemplateSave}
              onPartDirty={markTemplateDirty}
              onPartPending={setTemplatePending}
              alreadyCompleted={submitted}
              homeHref={homeHref ?? "/secondary"}
              content={secondaryDocument}
              mode={mode}
              focusPartId={segment.partId}
              partInstances={[segment.instance]}
              partLabels={{ [segment.partId]: segment.label }}
              title={freeze.title}
              subtitle={freeze.instructions || undefined}
              visiblePartIds={[segment.sectionId]}
              initialSubmission={initialTemplateSubmission}
              initialRecordings={initialSpeakingRecordings}
              segmentMode
              deferOverallCompletion
            />
          ) : null}
        </fieldset>

        {authFailure && homeworkId ? (
          <StudentActionFailureNotice
            failure={authFailure.failure}
            homeworkId={homeworkId}
            action={authFailure.action}
            retainedWorkMessage={localState === "kept" ? "Your answers are kept on this device." : undefined}
            onRetry={retryIntent ? retrySave : clearAuthFailure}
          />
        ) : null}

        {notice ? (
          <p role="status" aria-live="polite" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
            {notice}
          </p>
        ) : null}

        {!submitted && conflicts.length ? (
          <div role="alert" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-950">
            Some answers were changed both on this device and on another device. Choose which version to keep for those answers. The other answers are preserved.
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => resolveConflicts(true)} className="min-h-11 rounded-lg border border-amber-700 bg-white px-3 font-bold">Keep this device&apos;s answers</button>
              <button type="button" onClick={() => resolveConflicts(false)} className="min-h-11 rounded-lg border border-amber-700 bg-white px-3 font-bold">Keep server&apos;s answers</button>
            </div>
          </div>
        ) : null}
        {!submitted && !conflicts.length && draftSaved ? <p role="status" className="mt-4 text-sm font-semibold text-emerald-800">Draft saved. You can return to this homework later.</p> : null}
        {!submitted && !conflicts.length && !draftSaved && localState === "kept" ? <p role="status" className="mt-4 text-sm font-semibold text-stone-700">Draft kept on this device. Save draft to sync your work.</p> : null}
        {!submitted && !draftSaved && localState === "unavailable" ? <p role="alert" className="mt-4 text-sm font-semibold text-amber-800">This device cannot keep a backup. Save your draft before leaving.</p> : null}
        {refreshRequired ? <button type="button" onClick={() => { if (keepOnDevice()) window.location.reload(); else setNotice("This device cannot keep a backup. Keep this page open and ask your teacher for help before reloading."); }} className="mt-2 min-h-11 rounded-lg border border-amber-700 bg-white px-3 text-sm font-bold text-amber-950">Reload to recover</button> : null}
        {notice && retryIntent && !authFailure ? <button type="button" disabled={pending || conflicts.length > 0} onClick={retrySave} className="mt-2 min-h-11 rounded-lg border border-rose-700 bg-white px-3 text-sm font-bold text-rose-800">{retryIntent.submit ? "Retry submission" : "Retry save"}</button> : null}

        {!authoringPreview && !submitted && !conflicts.length && !refreshRequired ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4">
            {hasCollectionSegments ? <button type="button" disabled={pending || templatePending} onClick={() => handleNavigate(displayIndex)} className="min-h-11 rounded-xl border border-stone-300 px-4 text-sm font-bold disabled:opacity-50">{pending ? "Saving…" : "Save draft"}</button> : null}
            <button
              type="button"
              disabled={pending || templatePending || displayIndex === 0}
              onClick={() => handleNavigate(Math.max(0, displayIndex - 1))}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-stone-300 px-4 text-sm font-bold disabled:opacity-30"
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </button>
            {displayIndex < segments.length - 1 ? (
              <button
                type="button"
                disabled={pending || templatePending}
                onClick={() => handleNavigate(displayIndex + 1)}
                className={`inline-flex min-h-11 items-center gap-1 rounded-xl px-4 text-sm font-extrabold disabled:opacity-50 ${theme.action}`}
              >
                {pending ? "Saving…" : "Save & continue"}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={pending || templatePending}
                onClick={handleFinalSubmit}
                className="inline-flex min-h-11 items-center rounded-xl bg-violet-700 px-5 text-sm font-extrabold text-white disabled:opacity-50"
              >
                {pending ? "Submitting…" : "Submit homework"}
              </button>
            )}
          </div>
        ) : null}
      </section>
      </div>
    </div>
  );
}
