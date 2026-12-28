"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Clock3, LockKeyhole, RotateCcw } from "lucide-react";
import { PictureClozePlayer } from "@/components/picture-cloze/PictureClozePlayer";
import { PictureWritingPlayer } from "@/components/picture-writing/PictureWritingPlayer";
import { QuestionWritingPlayer } from "@/components/question-writing/QuestionWritingPlayer";
import { SentenceColumnsPlayer } from "@/components/sentence-columns/SentenceColumnsPlayer";
import { VerbTablePlayer } from "@/components/verb-table/VerbTablePlayer";
import { WordAnnotationPlayer } from "@/components/word-annotation/WordAnnotationPlayer";
import { saveHomeworkTemplatePart } from "@/lib/actions/homework-template-submission";
import {
  recordHomeworkFinalizationOutcome,
  recordHomeworkFinalizationStarted,
} from "@/lib/homework-finalization/diagnostics";
import { StudentActionFailureNotice } from "@/components/homework/StudentActionFailureNotice";
import { useStudentActionAuthFailure } from "@/lib/auth/use-student-action-auth-failure";
import type { HomeworkTemplatePartSnapshot, HomeworkTemplateSubmission } from "@/lib/homework-templates/homework-template-submission";
import { completedPrimarySections, primaryTemplateProgressKey, templateWritingDraftId, unsavedTemplateDeviceParts } from "@/lib/homework-templates/template-progress";
import { applyCollectionConflicts, clearCollectionDraft, readCollectionDraft, restoreCollectionDraft, writeCollectionDraft, type CollectionConflict, type CollectionResponses } from "@/lib/homework-collections/draft-storage";
import {
  HOMEWORK_TEMPLATE_ONE,
  type HomeworkTemplateOne,
  type PictureClozeSection,
  type PictureWritingSection,
  type QuestionWritingSection,
  type SentenceColumnsSection,
  type VerbTableSection,
  type WordAnnotationSection,
} from "@/lib/homework-templates/homework-template-one";
import {
  pictureClozePlayableFromHt1,
  pictureWritingPlayableFromHt1,
  questionWritingPlayableFromHt1,
  sentenceColumnsPlayableFromHt1,
  verbTablePlayableFromHt1,
  wordAnnotationPlayableFromHt1,
} from "@/lib/homework-templates/homework-template-one-playables";



type HomeworkTemplateOneSection = HomeworkTemplateOne["sections"][number];

type SavedProgress = {
  activeSectionId: string;
  doneSectionIds: string[];
};

function sortSections(document: HomeworkTemplateOne): HomeworkTemplateOneSection[] {
  return [...document.sections].sort((a, b) => a.order - b.order);
}

function skillLabel(skill: string): string {
  return skill.charAt(0).toUpperCase() + skill.slice(1);
}

function readProgress(
  storageKey: string | null,
  sectionIds: ReadonlySet<string>,
  fallbackActiveId: string,
): SavedProgress {
  try {
    const value = storageKey ? JSON.parse(window.localStorage.getItem(storageKey) ?? "null") : null;
    if (value && typeof value === "object") {
      const activeSectionId =
        typeof value.activeSectionId === "string" &&
        sectionIds.has(value.activeSectionId)
          ? value.activeSectionId
          : fallbackActiveId;
      const doneSectionIds = Array.isArray(value.doneSectionIds)
        ? value.doneSectionIds.filter(
            (id: unknown): id is string =>
              typeof id === "string" && sectionIds.has(id),
          )
        : [];
      return { activeSectionId, doneSectionIds };
    }
  } catch {
    /* Start clean when pilot data is malformed. */
  }
  return { activeSectionId: fallbackActiveId, doneSectionIds: [] };
}

function sectionAvailable(
  index: number,
  navSections: HomeworkTemplateOneSection[],
  doneSectionIds: ReadonlySet<string>,
  unlockAll: boolean,
): boolean {
  if (unlockAll) return true;
  if (index <= 0) return true;
  return navSections.slice(0, index).every((section) => doneSectionIds.has(section.id));
}

type TemplateActivity =
  | { kind: "picture_cloze"; activity: ReturnType<typeof pictureClozePlayableFromHt1> }
  | { kind: "word_annotation"; activity: ReturnType<typeof wordAnnotationPlayableFromHt1> }
  | { kind: "sentence_columns"; activity: ReturnType<typeof sentenceColumnsPlayableFromHt1> }
  | { kind: "verb_table"; activity: ReturnType<typeof verbTablePlayableFromHt1> }
  | { kind: "picture_writing"; activity: ReturnType<typeof pictureWritingPlayableFromHt1> }
  | { kind: "question_writing"; activity: ReturnType<typeof questionWritingPlayableFromHt1> };

function PrimaryTemplatePart({
  playable, partId, homeworkId, studentId, snapshot, eyebrow, readOnly, doneLabel, onReady, onDirty,
}: {
  playable: TemplateActivity;
  partId: string; homeworkId?: string; studentId?: string;
  snapshot?: HomeworkTemplatePartSnapshot; eyebrow?: string;
  readOnly?: boolean; doneLabel: string;
  onReady: (snapshot: HomeworkTemplatePartSnapshot) => void;
  onDirty: (partId: string) => void;
}) {
  const base = useRef<CollectionResponses>({ [partId]: { answers: snapshot?.answers ?? {} } });
  const [answers, setAnswers] = useState(snapshot?.answers ?? {});
  const [conflicts, setConflicts] = useState<CollectionConflict[]>([]);
  const enabled = !!studentId && !!homeworkId && !readOnly;
  const [ready, setReady] = useState(!enabled);
  const [device, setDevice] = useState<"none" | "kept" | "unavailable">("none");
  const initialized = useRef(false);
  const lastSnapshot = useRef(snapshot);
  useEffect(() => {
    if (!enabled || !studentId || !homeworkId || initialized.current) return;
    const timer = window.setTimeout(() => {
      initialized.current = true;
      const local = readCollectionDraft(studentId, templateWritingDraftId(homeworkId, partId));
      if (local) {
        const recovered = restoreCollectionDraft(base.current, local, new Set([partId]));
        setAnswers(recovered.responses[partId]?.answers ?? {});
        setConflicts(recovered.conflicts);
        if (recovered.dirty || recovered.conflicts.length) setDevice("kept");
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, studentId, homeworkId, partId]);

  useEffect(() => {
    if (!snapshot || snapshot === lastSnapshot.current) return;
    lastSnapshot.current = snapshot;
    base.current = { [partId]: { answers: snapshot.answers } };
    const timer = window.setTimeout(() => setDevice("none"), 0);
    return () => window.clearTimeout(timer);
  }, [snapshot, partId]);

  const change = (next: Record<string, string>) => {
    onDirty(partId);
    setAnswers(next);
    if (enabled && studentId && homeworkId) {
      setDevice(writeCollectionDraft(studentId, templateWritingDraftId(homeworkId, partId), {
        version: 1, base: base.current, responses: { [partId]: { answers: next } }, activePartId: partId,
      }) ? "kept" : "unavailable");
    }
  };
  const resolve = (keepDevice: boolean) => {
    const chosen = keepDevice
      ? applyCollectionConflicts({ [partId]: { answers } }, conflicts)[partId]?.answers ?? {}
      : answers;
    change(chosen);
    setConflicts([]);
  };
  if (!ready) return <p role="status" className="p-4 text-sm font-semibold">Opening your saved answers.</p>;
  return <>
    {conflicts.length > 0 ? <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-bold text-amber-950">
      Your answers changed on this device and another device. Choose which to keep for those answers.
      <div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={() => resolve(true)} className="min-h-11 rounded-lg border bg-white px-3">Keep this device&apos;s answers</button><button type="button" onClick={() => resolve(false)} className="min-h-11 rounded-lg border bg-white px-3">Keep server&apos;s answers</button></div>
    </div> : null}
    {device === "unavailable" ? <p role="alert" className="text-sm font-semibold text-amber-800">This device cannot keep a backup. Complete and save this part before leaving.</p> : device === "kept" && !conflicts.length ? <p role="status" className="text-sm font-semibold text-stone-700">Answers kept on this device until you save this part.</p> : null}
    <fieldset disabled={readOnly || conflicts.length > 0} className="min-w-0 border-0 p-0">
      {playable.kind === "picture_cloze" ? <PictureClozePlayer activity={playable.activity} eyebrow={eyebrow} answers={answers} onAnswersChange={change} doneLabel={doneLabel} onMastered={readOnly ? undefined : onReady} /> :
        playable.kind === "word_annotation" ? <WordAnnotationPlayer activity={playable.activity} eyebrow={eyebrow} answers={Object.fromEntries(Object.entries(answers).filter((entry): entry is [string, "adjective" | "adverb"] => entry[1] === "adjective" || entry[1] === "adverb"))} onAnswersChange={change} onMastered={readOnly ? undefined : onReady} /> :
        playable.kind === "sentence_columns" ? <SentenceColumnsPlayer activity={playable.activity} eyebrow={eyebrow} answers={Object.fromEntries(Object.entries(answers).filter((entry): entry is [string, "subject" | "action" | "extra"] => ["subject", "action", "extra"].includes(entry[1])))} onAnswersChange={change} onMastered={readOnly ? undefined : onReady} /> :
        playable.kind === "verb_table" ? <VerbTablePlayer activity={playable.activity} eyebrow={eyebrow} answers={answers} onAnswersChange={change} onMastered={readOnly ? undefined : onReady} /> :
        playable.kind === "picture_writing" ? <PictureWritingPlayer activity={playable.activity} eyebrow={eyebrow} answers={answers} onAnswersChange={change} onReady={readOnly ? undefined : onReady} /> :
        <QuestionWritingPlayer activity={playable.activity} eyebrow={eyebrow} answers={answers} onAnswersChange={change} doneLabel={doneLabel} onReady={readOnly ? undefined : onReady} />}
    </fieldset>
  </>;
}


export function HomeworkTemplateOnePilot({
  homeworkId,
  studentId,
  initialSubmission,
  initialSavedParts,
  onPartSaved,
  onPartDirty,
  onPartPending,
  alreadyCompleted = false,
  homeHref = "/primary",
  document: documentProp,
  mode = "student",
  focusSectionId = null,
  deferOverallCompletion = false,
  segmentMode = false,
}: {
  homeworkId?: string;
  studentId?: string;
  initialSubmission?: HomeworkTemplateSubmission | null;
  initialSavedParts?: Record<string, HomeworkTemplatePartSnapshot>;
  onPartSaved?: (partId: string, snapshot: HomeworkTemplatePartSnapshot) => void;
  onPartPending?: (pending: boolean) => void;
  onPartDirty?: (partId: string) => void;
  alreadyCompleted?: boolean;
  /** Where to send the student after they finish assigned homework. */
  homeHref?: string;
  /** Frozen graded-track / template clone; defaults to live source template. */
  document?: HomeworkTemplateOne;
  /** Compiler embed: unlock parts, skip pilot chrome/storage, follow focus. */
  mode?: "student" | "authoring-preview";
  /** Section id (e.g. picture-cloze) to show while authoring. */
  focusSectionId?: string | null;
  /** Mixed collections submit globally after their generic activities. */
  deferOverallCompletion?: boolean;
  /** Embedded inside GradedTrackPlayer — hides sidebar nav and outer chrome. */
  segmentMode?: boolean;
} = {}) {
  const router = useRouter();
  const authoringPreview = mode === "authoring-preview";
  const storageKey = primaryTemplateProgressKey(homeworkId, studentId);
  const templateDocument = documentProp ?? HOMEWORK_TEMPLATE_ONE;

  const navSections = useMemo(
    () => sortSections(templateDocument),
    [templateDocument],
  );
  const sectionIds = useMemo(
    () => new Set(navSections.map((section) => section.id)),
    [navSections],
  );
  const firstSectionId = navSections[0]?.id ?? "";

  const [savedSnapshots, setSavedSnapshots] = useState(initialSavedParts ?? initialSubmission?.content.parts ?? {});
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const unsavedParts = useRef(new Set<string>());
  const markDirty = (partId: string) => { unsavedParts.current.add(partId); onPartDirty?.(partId); };
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const restored = useRef(false);
  const submitted = alreadyCompleted || initialSubmission?.status === "submitted";
  const [activeSectionId, setActiveSectionId] = useState(() => {
    if (authoringPreview && focusSectionId && sectionIds.has(focusSectionId)) {
      return focusSectionId;
    }
    return firstSectionId;
  });
  const [doneSectionIds, setDoneSectionIds] = useState<Set<string>>(
    () => completedPrimarySections(sectionIds, savedSnapshots),
  );
  const [resetNonce, setResetNonce] = useState(0);
  const [hydrated, setHydrated] = useState(authoringPreview);
  const [completionNotice, setCompletionNotice] = useState(
    alreadyCompleted
      ? "This homework has already been submitted. You can review saved work."
      : "",
  );
  const { authFailure, captureAuthFailure, clearAuthFailure } =
    useStudentActionAuthFailure();

  useEffect(() => {
    if (authoringPreview || restored.current) return;
    const timer = window.setTimeout(() => {
      restored.current = true;
      const serverDone = completedPrimarySections(sectionIds, savedSnapshots);
      const firstIncomplete = navSections.find((section) => !serverDone.has(section.id))?.id ?? firstSectionId;
      const saved = readProgress(storageKey, sectionIds, homeworkId ? firstIncomplete : firstSectionId);
      const index = navSections.findIndex((section) => section.id === saved.activeSectionId);
      const done = homeworkId ? serverDone : new Set(saved.doneSectionIds);
      setActiveSectionId(sectionAvailable(index, navSections, done, submitted) ? saved.activeSectionId : firstIncomplete);
      setDoneSectionIds(done);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authoringPreview, firstSectionId, sectionIds, storageKey, savedSnapshots, navSections, homeworkId, submitted]);

  useEffect(() => {
    if (authoringPreview || !hydrated || !storageKey) return;
    try { window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        activeSectionId,
        doneSectionIds: homeworkId ? [] : [...doneSectionIds],
      } satisfies SavedProgress),
    ); } catch { /* Cursor persistence must not block the assignment. */ }
  }, [
    activeSectionId,
    authoringPreview,
    doneSectionIds,
    hydrated,
    storageKey,
    homeworkId,
  ]);

  useEffect(() => {
    if (!authoringPreview || !focusSectionId) return;
    if (sectionIds.has(focusSectionId)) {
      setActiveSectionId(focusSectionId);
    }
  }, [authoringPreview, focusSectionId, sectionIds]);

  const reset = () => {
    setActiveSectionId(firstSectionId);
    setDoneSectionIds(new Set());
    setResetNonce((value) => value + 1);
    setCompletionNotice("");
    clearAuthFailure();
    if (!authoringPreview && !homeworkId && storageKey) { try { window.localStorage.removeItem(storageKey); } catch { /* optional pilot cursor */ } }
  };

  const markSectionDoneAndAdvance = (sectionId: string) => {
    setDoneSectionIds((current) => new Set(current).add(sectionId));
    const index = navSections.findIndex((section) => section.id === sectionId);
    const next = index >= 0 ? navSections[index + 1] : undefined;
    if (next) setActiveSectionId(next.id);
  };

  const savePartThen = async (partId: string, snapshot: HomeworkTemplatePartSnapshot, submit: boolean, onSaved: () => void) => {
    if (pendingRef.current || submitted) return;
    if (!homeworkId) { onSaved(); return; }
    pendingRef.current = true;
    setPending(true);
    onPartPending?.(true);
    clearAuthFailure();
    if (submit) {
      setCompletionNotice("Submitting your work…");
      recordHomeworkFinalizationStarted(homeworkId, "homework_template");
    } else setCompletionNotice("Saving your work.");
    try {
      const result = await saveHomeworkTemplatePart({ homeworkId, partId, snapshot, submit, expectedPart: savedSnapshots[partId] ?? null });
      if (submit) recordHomeworkFinalizationOutcome(homeworkId, "homework_template", result);
      if (!mounted.current) return;
      if (!result.ok) {
        if (captureAuthFailure(result, submit ? "submit_template" : "save_template_part")) setCompletionNotice("");
        else setCompletionNotice(result.error);
        return;
      }
      unsavedParts.current.delete(partId);
      setSavedSnapshots((current) => ({ ...current, [partId]: snapshot }));
      onPartSaved?.(partId, snapshot);
      if (studentId) clearCollectionDraft(studentId, templateWritingDraftId(homeworkId, partId));
      setCompletionNotice("Part saved.");
      onSaved();
    } catch {
      if (mounted.current) setCompletionNotice("We couldn't save your work. Check your connection and try again.");
    } finally {
      pendingRef.current = false;
      if (mounted.current) { setPending(false); onPartPending?.(false); }
    }
  };

  const completeSection = (sectionId: string, snapshot: HomeworkTemplatePartSnapshot) => {
    if (submitted || pendingRef.current) return;
    if (segmentMode && deferOverallCompletion) {
      void savePartThen(sectionId, snapshot, false, () => setDoneSectionIds((current) => new Set(current).add(sectionId)));
      return;
    }
    const index = navSections.findIndex((section) => section.id === sectionId);
    const isLast = index >= 0 && index === navSections.length - 1;
    const submit = isLast && !!homeworkId && !deferOverallCompletion;
    if (submit && studentId && homeworkId) {
      const priorParts = navSections.filter(part => part.id !== sectionId).map(part => ({ id: part.id, label: part.title }));
      const stored = unsavedTemplateDeviceParts(studentId, homeworkId, priorParts, savedSnapshots, "primary");
      const changed = priorParts.filter(part => unsavedParts.current.has(part.id) || stored.some(saved => saved.id === part.id));
      if (changed.length) { setCompletionNotice("Save your changed activities before submitting: " + changed.map(part => part.label).join(", ")); return; }
    }
    void savePartThen(sectionId, snapshot, submit, () => {
      if (submit) {
        setDoneSectionIds((current) => new Set(current).add(sectionId));
        setCompletionNotice("Homework submitted - heading home.");
        router.push(homeHref);
      } else markSectionDoneAndAdvance(sectionId);
    });
  };



  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl p-6 text-lg font-extrabold text-kid-ink">
        Opening homework template…
      </div>
    );
  }

  const assigned = Boolean(homeworkId);
  const embedded = authoringPreview || assigned || segmentMode;
  const activeIndex = navSections.findIndex(
    (section) => section.id === activeSectionId,
  );
  const activeSection =
    (activeIndex >= 0 ? navSections[activeIndex] : navSections[0]) ?? null;
  const previousSection =
    activeIndex > 0 ? (navSections[activeIndex - 1] ?? null) : null;
  const partNumber = activeIndex >= 0 ? activeIndex + 1 : 1;
  const partCount = navSections.length;

  const activePlayable = (() => {
    if (!activeSection) return null;
    switch (activeSection.kind) {
      case "picture_cloze":
        return {
          kind: "picture_cloze" as const,
          activity: pictureClozePlayableFromHt1(
            activeSection as PictureClozeSection,
          ),
        };
      case "word_annotation":
        return {
          kind: "word_annotation" as const,
          activity: wordAnnotationPlayableFromHt1(
            activeSection as WordAnnotationSection,
          ),
        };
      case "sentence_columns":
        return {
          kind: "sentence_columns" as const,
          activity: sentenceColumnsPlayableFromHt1(
            activeSection as SentenceColumnsSection,
          ),
        };
      case "verb_table":
        return {
          kind: "verb_table" as const,
          activity: verbTablePlayableFromHt1(
            activeSection as VerbTableSection,
          ),
        };
      case "picture_writing":
        return {
          kind: "picture_writing" as const,
          activity: pictureWritingPlayableFromHt1(
            activeSection as PictureWritingSection,
          ),
        };
      case "question_writing":
        if (activeSection.status !== "ready") return null;
        return {
          kind: "question_writing" as const,
          activity: questionWritingPlayableFromHt1(
            activeSection as QuestionWritingSection,
          ),
        };
      default:
        return null;
    }
  })();

  const eyebrow =
    activeSection
      ? `Part ${partNumber} of ${partCount} · ${skillLabel(activeSection.skill)}`
      : undefined;

  return (
    <div
      className={
        embedded
          ? "space-y-4 p-3 sm:p-4"
          : "min-h-dvh bg-[linear-gradient(180deg,#eff8ff_0%,#fff9ed_100%)] px-3 py-5 sm:px-6"
      }
    >
      <div className={embedded ? "space-y-4" : "mx-auto max-w-7xl space-y-4"}>
        {authoringPreview && !segmentMode ? (
          <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-white/95 px-4 py-3 shadow-sm">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-amber-800">
                Teacher preview · student view
              </p>
              <h1 className="mt-1 text-xl font-black tracking-tight text-[#17375e]">
                {templateDocument.title}
              </h1>
              <p className="text-sm font-semibold text-slate-600">
                {templateDocument.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900">
                <Clock3 className="h-4 w-4" />~
                {templateDocument.estimatedMinutes} min
              </span>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Reset preview
              </button>
            </div>
          </header>
        ) : assigned || segmentMode ? null : (
          <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-white/95 px-4 py-3 shadow-sm">
            <div>
              <Link
                href="/pilots"
                className="text-xs font-bold text-sky-700 hover:underline"
              >
                ← Pilots
              </Link>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-[#17375e]">
                {templateDocument.title}
              </h1>
              <p className="text-sm font-semibold text-slate-600">
                {templateDocument.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900">
                <Clock3 className="h-4 w-4" />~
                {templateDocument.estimatedMinutes} min
              </span>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Reset pilot
              </button>
            </div>
          </header>
        )}

        {authFailure && homeworkId ? (
          <StudentActionFailureNotice
            failure={authFailure.failure}
            homeworkId={homeworkId}
            action={authFailure.action}
            onRetry={clearAuthFailure}
          />
        ) : null}

        {completionNotice ? (
          <p role="status" aria-live="polite" className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-black text-emerald-900">
            {completionNotice}
          </p>
        ) : null}

        <div className={segmentMode ? "min-w-0 space-y-3" : "grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]"}>
          {!segmentMode ? (
          <aside className="space-y-2 lg:sticky lg:top-4 lg:self-start">
            <div className="flex items-center justify-between gap-2 px-2">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">
                {partCount}-part homework
              </p>
              {!assigned ? (
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  aria-label="Reset progress"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              ) : null}
            </div>
            {navSections.map((item, index) => {
              const available = sectionAvailable(
                index,
                navSections,
                doneSectionIds,
                authoringPreview || submitted,
              );
              const active = item.id === activeSectionId;
              const done = doneSectionIds.has(item.id);
              return (
                <button
                  type="button"
                  disabled={!available || pending}
                  onClick={() => {
                    if (available) setActiveSectionId(item.id);
                  }}
                  key={item.id}
                  className={`w-full rounded-xl border-2 p-3 text-left ${
                    active
                      ? "border-sky-500 bg-white shadow-sm"
                      : available
                        ? "border-slate-300 bg-white hover:border-sky-400"
                        : "border-slate-200 bg-white/60 text-slate-500"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                        done
                          ? "bg-emerald-500 text-white"
                          : active
                            ? "bg-[#17375e] text-white"
                            : available
                              ? "bg-sky-100 text-sky-900"
                              : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {done ? <Check className="h-4 w-4" /> : item.order}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-black">{item.title}</p>
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide">
                        {item.skill}
                        {available ? " · ready" : " · locked"}
                      </p>
                    </div>
                    {!available ? (
                      <LockKeyhole className="ml-auto h-4 w-4 shrink-0" />
                    ) : null}
                  </div>
                </button>
              );
            })}
          </aside>
          ) : null}

          <fieldset disabled={pending || submitted} className="min-w-0 space-y-3 border-0 p-0">
            {!segmentMode && previousSection ? (
              <button
                type="button"
                onClick={() => setActiveSectionId(previousSection.id)}
                className="text-sm font-black text-sky-800 underline underline-offset-4"
              >
                Back to Part {previousSection.order}
              </button>
            ) : null}

            {activeSection && activePlayable ? (
              <PrimaryTemplatePart
                key={resetNonce + ":" + activeSection.id}
                playable={activePlayable}
                onDirty={markDirty}
                partId={activeSection.id}
                homeworkId={authoringPreview ? undefined : homeworkId}
                studentId={studentId}
                snapshot={savedSnapshots[activeSection.id]}
                eyebrow={eyebrow}
                readOnly={submitted}
                doneLabel={assigned && activeIndex === navSections.length - 1 && !segmentMode ? "Finish homework" : "Done"}
                onReady={(snapshot) => completeSection(activeSection.id, snapshot)}
              />
            ) : null}


            {activeSection && !activePlayable ? (
              <p className="rounded-xl border-2 border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-950">
                This part isn’t available in the current preview document.
              </p>
            ) : null}
          </fieldset>
        </div>
      </div>
    </div>
  );
}
