"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StudentActionFailureNotice } from "@/components/homework/StudentActionFailureNotice";
import { saveHomeworkWritingSubmission } from "@/lib/actions/homework-writing-submission";
import {
  recordHomeworkFinalizationOutcome,
  recordHomeworkFinalizationStarted,
} from "@/lib/homework-finalization/diagnostics";
import {
  isStudentActionAuthFailure,
  type StudentActionAuthFailure,
} from "@/lib/auth/student-action-auth";
import { countWritingWords } from "@/lib/class-homework/normalize";
import type { HomeworkWritingSubmission } from "@/lib/data/homework-writing-submissions";
import {
  clearHomeworkWritingDraft,
  readHomeworkWritingDraft,
  resolveHomeworkWritingDraft,
  writeHomeworkWritingDraft,
} from "@/lib/homework-writing/draft-storage";
import { recordHomeworkJourneyEvent } from "@/lib/homework-journey/diagnostics";

type Props = {
  homeworkId: string;
  studentId: string;
  prompt: string;
  payloadInstructions?: string;
  minWords?: number;
  alreadyCompleted: boolean;
  initialSubmission: HomeworkWritingSubmission | null;
  homeHref?: string;
  homeLabel?: string;
};

export function HomeworkWritingPromptPlayer({
  homeworkId,
  studentId,
  prompt,
  payloadInstructions,
  minWords = 0,
  alreadyCompleted,
  initialSubmission,
  homeHref = "/primary",
  homeLabel = "Back to Home",
}: Props) {
  const [text, setText] = useState(initialSubmission?.text ?? "");
  const [status, setStatus] = useState<"in_progress" | "submitted">(
    initialSubmission?.status === "submitted" || alreadyCompleted ? "submitted" : "in_progress",
  );
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const [deviceState, setDeviceState] = useState<"none" | "kept" | "unavailable">("none");
  const [retrySubmit, setRetrySubmit] = useState<boolean | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const serverBase = useRef({ text: initialSubmission?.text ?? "", updatedAt: initialSubmission?.updatedAt ?? null });
  const [conflict, setConflict] = useState<string | null>(null);
  const [refreshRequired, setRefreshRequired] = useState(false);
  const recoveredIdentity = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authFailure, setAuthFailure] = useState<{
    failure: StudentActionAuthFailure;
    action: "save_draft" | "submit";
  } | null>(null);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(initialSubmission?.updatedAt ?? null);

  useEffect(() => {
    const identity = studentId + ":" + homeworkId;
    if (recoveredIdentity.current === identity) return;
    const applyRecoveredDraft = () => {
      recoveredIdentity.current = identity;
      setDraftReady(true);
      const submitted = initialSubmission?.status === "submitted" || alreadyCompleted;
      if (submitted) {
        clearHomeworkWritingDraft(studentId, homeworkId);
        setText(initialSubmission?.text ?? "");
        setStatus("submitted");
        setSavedAt(initialSubmission?.updatedAt ?? null);
        setRecoveryNotice(null);
        return;
      }

      const localDraft = readHomeworkWritingDraft(studentId, homeworkId);
      const recovery = resolveHomeworkWritingDraft(localDraft, serverBase.current);
      if (localDraft && recovery === "device") {
        setText(localDraft.text);
        setSavedAt(null);
        setDeviceState("kept");
        setRecoveryNotice("We restored writing that was kept safely on this device.");
      } else {
        setText(serverBase.current.text);
        setSavedAt(serverBase.current.updatedAt);
        setRecoveryNotice(null);
        if (localDraft && recovery === "conflict") setConflict(localDraft.text);
      }
      setStatus("in_progress");
    };

    const timeoutId = window.setTimeout(applyRecoveredDraft, 0);
    return () => window.clearTimeout(timeoutId);
  }, [alreadyCompleted, homeworkId, initialSubmission, studentId]);

  const wordCount = countWritingWords(text);
  const canSubmit = text.trim().length > 0 && (minWords <= 0 || wordCount >= minWords);
  const locked = status === "submitted";

  function keepDraft(nextText: string) {
    const kept = writeHomeworkWritingDraft(studentId, homeworkId, nextText, new Date().toISOString(), serverBase.current);
    setDeviceState(kept ? "kept" : "unavailable");
    return kept;
  }

  function chooseWriting(useLocal: boolean) {
    const next = useLocal && conflict !== null ? conflict : serverBase.current.text;
    setText(next);
    keepDraft(next);
    setSavedAt(null);
    setConflict(null);
  }

  async function persist(submit: boolean) {
    if (savingRef.current || locked || conflict !== null || refreshRequired || (submit && !canSubmit)) return;
    savingRef.current = true;
    const startedAt = performance.now();
    setSaving(true);
    setRetrySubmit(null);
    setError(null);
    setAuthFailure(null);
    if (submit) recordHomeworkFinalizationStarted(homeworkId, "writing_prompt");
    try {
      const result = await saveHomeworkWritingSubmission({ homeworkId, text, submit, expectedUpdatedAt: serverBase.current.updatedAt });
      if (!mounted.current) return;
      recordHomeworkJourneyEvent({
        surface: "student",
        name: submit ? "submit_settled" : "save_settled",
        homeworkId,
        status: result.ok ? "succeeded" : "failed",
        durationMs: Math.max(0, performance.now() - startedAt),
        synthetic: prompt.startsWith("WKE-003"),
      });
      if (submit) recordHomeworkFinalizationOutcome(homeworkId, "writing_prompt", result);
      if (!result.ok) {
        if ("staleDraft" in result && result.staleDraft) { setRefreshRequired(true); setError(result.error); return; }
        setRetrySubmit(submit);
        if (isStudentActionAuthFailure(result)) {
          setAuthFailure({
            failure: result,
            action: submit ? "submit" : "save_draft",
          });
        } else {
          setError(result.error);
        }
        return;
      }
      clearHomeworkWritingDraft(studentId, homeworkId);
      setDeviceState("none");
      setRecoveryNotice(null);
      setStatus(result.status);
      const savedTime = result.updatedAt ?? new Date().toISOString();
      serverBase.current = { text: text.trim(), updatedAt: savedTime };
      setSavedAt(savedTime);
    } catch {
      if (!mounted.current) return;
      setError(submit ? "We couldn't confirm submission. Check your connection and try again." : "We couldn't save to your teacher. Check your connection and try again.");
      setRetrySubmit(submit);
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  }

  if (!draftReady) return <p role="status" className="p-4 text-sm font-semibold">Opening your saved writing.</p>;

  if (status === "submitted") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-[1.75rem] border border-[var(--pl-border)] bg-[var(--pl-card)] px-4 py-8 text-center shadow-sm"
      >
        <h2 className="text-2xl font-extrabold text-[var(--pl-ink)]">Submitted!</h2>
        <p className="mt-2 text-sm font-semibold text-[var(--pl-muted)]">
          Your teacher can read your writing in Class Hub.
        </p>
        <Link
          href={homeHref}
          className="mt-6 inline-flex min-h-12 items-center justify-center rounded-2xl bg-[var(--pl-teal)] px-5 text-sm font-extrabold text-white transition hover:bg-[var(--pl-teal-hover)]"
        >
          {homeLabel}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-[1.75rem] border border-[var(--pl-border)] bg-[var(--pl-card)] px-4 py-5 shadow-sm">
      <div>
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-[var(--pl-muted)]">
          Writing prompt
        </h2>
        <p className="mt-2 whitespace-pre-wrap text-lg font-semibold text-[var(--pl-ink)]">
          {prompt}
        </p>
        {payloadInstructions ? (
          <p className="mt-3 whitespace-pre-wrap text-sm font-semibold text-[var(--pl-muted)]">
            {payloadInstructions}
          </p>
        ) : null}
      </div>

      <label className="block">
        <span className="text-sm font-extrabold text-[var(--pl-ink)]">Your writing</span>
        <textarea
          value={text}
          disabled={locked || saving || conflict !== null}
          onChange={(event) => {
            const nextText = event.target.value;
            setText(nextText);
            keepDraft(nextText);
            setSavedAt(null);
            setRecoveryNotice(null);
            setError(null);
            setAuthFailure(null);
            setRetrySubmit(null);
          }}
          rows={10}
          className="mt-2 w-full rounded-2xl border border-[var(--pl-border)] bg-white px-4 py-3 text-base font-medium text-[var(--pl-ink)] outline-none focus:border-[var(--pl-teal)]"
          placeholder="Write here…"
          aria-label="Your writing"
        />
      </label>

      {minWords > 0 ? (
        <p className="text-sm font-semibold text-[var(--pl-muted)]">
          At least {minWords} word{minWords === 1 ? "" : "s"} ({wordCount}/{minWords})
        </p>
      ) : (
        <p className="text-sm font-semibold text-[var(--pl-muted)]">{wordCount} words</p>
      )}

      {conflict !== null ? <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-950">
        Your writing changed on this device and on another device. Choose which draft to keep.
        <details className="mt-2"><summary className="cursor-pointer font-bold">Compare writing on this device</summary><p className="mt-2 whitespace-pre-wrap rounded-lg bg-white p-2 font-medium">{conflict || "(Empty draft)"}</p></details>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={() => chooseWriting(true)} className="min-h-11 rounded-lg border border-amber-700 bg-white px-3 font-bold">Keep this device&apos;s writing</button>
          <button type="button" onClick={() => chooseWriting(false)} className="min-h-11 rounded-lg border border-amber-700 bg-white px-3 font-bold">Keep server&apos;s writing</button>
        </div>
      </div> : null}
      {refreshRequired ? <button type="button" onClick={() => { if (keepDraft(text)) window.location.reload(); else setError("This device cannot keep a backup. Keep this page open and ask your teacher for help before reloading."); }} className="min-h-11 rounded-lg border border-amber-700 bg-white px-3 text-sm font-bold">Reload to recover</button> : null}
      {recoveryNotice ? (
        <p role="status" className="text-sm font-semibold text-emerald-800">
          {recoveryNotice}
        </p>
      ) : deviceState === "kept" ? (
        <p role="status" className="text-xs font-semibold text-stone-700">Draft kept on this device. Save draft to sync your work.</p>
      ) : deviceState === "unavailable" ? (
        <p role="alert" className="text-xs font-semibold text-amber-800">This device cannot keep a backup. Save your draft before leaving.</p>
      ) : savedAt && status === "in_progress" ? (
        <p role="status" className="text-xs font-semibold text-emerald-700">
          Draft saved.
        </p>
      ) : null}
      {authFailure ? (
        <StudentActionFailureNotice
          failure={authFailure.failure}
          homeworkId={homeworkId}
          action={authFailure.action}
          retainedWorkMessage={deviceState === "kept" ? "Your writing is still kept on this device." : undefined}
          onRetry={() => { if (retrySubmit !== null) void persist(retrySubmit); else setAuthFailure(null); }}
        />
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {error}
        </p>
      ) : null}

      {error && retrySubmit !== null ? <button type="button" disabled={saving} onClick={() => void persist(retrySubmit)} className="min-h-11 rounded-xl border border-red-600 px-3 text-sm font-bold text-red-700">{retrySubmit ? "Retry submission" : "Retry save"}</button> : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={locked || saving || conflict !== null || refreshRequired}
          onClick={() => void persist(false)}
          className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-[var(--pl-border)] bg-white px-5 text-sm font-extrabold text-[var(--pl-ink)] transition hover:border-[var(--pl-purple)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save draft"}
        </button>
        <button
          type="button"
          disabled={locked || saving || !canSubmit || conflict !== null || refreshRequired}
          onClick={() => void persist(true)}
          className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-[var(--pl-teal)] px-5 text-sm font-extrabold text-white transition hover:bg-[var(--pl-teal-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Submitting…" : "Submit"}
        </button>
      </div>
    </div>
  );
}
