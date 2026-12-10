"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock3 } from "lucide-react";
import { forkWkeLibraryItemToBank } from "@/lib/actions/wke-library";
import { getWkeCollection } from "@/lib/wke-library/collections";
import { isAssignableStudioHomeworkFormat } from "@/lib/class-homework/assignable-studio-formats";
import type { SpacePlayPackView } from "@/lib/teacher-space/pack-to-screens";
import type { WkeLibraryItemSummary } from "@/lib/wke-library/types";
import { isWkeLibraryItemAvailable } from "@/lib/wke-library/availability";
import { AssignStudioActivityHomeworkOverlay } from "@/components/teacher/AssignStudioActivityHomeworkOverlay";
import { newClassForLibraryHref } from "@/lib/teacher-access/library-class-journey";
import { FIRST_LESSON_PATH } from "@/lib/teacher-access/first-lesson";

const LessonPlayer = dynamic(
  () =>
    import("@/components/lesson/LessonPlayer").then(
      (module) => module.LessonPlayer,
    ),
  {
    ssr: false,
    loading: () => (
      <p role="status" className="p-8 text-center text-sm text-stone-500">
        Opening the student preview…
      </p>
    ),
  },
);

export function LibraryActivityPreview({
  item,
  view,
  classes,
  classLoadError,
  initialClassId,
  returnToStarter = false,
}: {
  item: WkeLibraryItemSummary;
  view: SpacePlayPackView | null;
  classes: readonly { id: string; title: string }[];
  classLoadError: boolean;
  initialClassId?: string;
  returnToStarter?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activityId, setActivityId] = useState<string | null>(null);
  const preparedCopy = useRef<string | null>(null);
  const close = useCallback(() => setActivityId(null), []);
  const collection = item.catalog
    ? getWkeCollection(item.catalog.collectionId)
    : null;
  const backHref = returnToStarter ? FIRST_LESSON_PATH : collection
    ? `/teacher/activity-builder/library?collection=${collection.id}`
    : "/teacher/activity-builder/library";

  async function assign() {
    setBusy(true);
    setError(null);
    try {
      if (!preparedCopy.current)
        preparedCopy.current = (
          await forkWkeLibraryItemToBank({ libraryItemId: item.id })
        ).activityId;
      setActivityId(preparedCopy.current);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not prepare this activity.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      <Link
        href={backHref}
        className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-violet-700"
      >
        <ArrowLeft className="h-4 w-4" />
        {returnToStarter ? "Back to your lesson plan" : collection
          ? `Back to ${collection.shortTitle}`
          : "Back to the library"}
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-violet-100 bg-violet-50 p-5">
        <div className="max-w-2xl">
          <p className="text-xs font-bold text-violet-700">
            {item.cefr} · {collection?.title ?? "WKE Library"}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-stone-900">
            {item.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            {item.catalog?.objective ?? item.description}
          </p>
          {item.catalog ? (
            <>
              <p className="mt-3 flex flex-wrap items-center gap-3 text-xs text-stone-500">
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-3.5 w-3.5" />
                  About {item.catalog.minutes} min
                </span>
                <span>{item.catalog.itemCount} items</span>
                {item.creditName ? <span>By {item.creditName}</span> : null}
              </p>
              <p className="mt-3 flex items-start gap-2 text-sm text-stone-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                {item.catalog.successCriteria}
              </p>
            </>
          ) : null}
        </div>
        {!isWkeLibraryItemAvailable(item) ? (
          <Link
            href="/teacher/admin/wke-library"
            className="text-sm font-semibold text-amber-900 underline"
          >
            Draft · Review words and recordings
          </Link>
        ) : isAssignableStudioHomeworkFormat(item.format) && !classLoadError && !classes.length ? (
          <Link href={newClassForLibraryHref(item.id, returnToStarter ? "first-lesson" : undefined)} className="inline-flex min-h-11 items-center rounded-xl bg-violet-700 px-5 text-sm font-semibold text-white">Create class & assign</Link>
        ) : isAssignableStudioHomeworkFormat(item.format) ? (
          <button
            type="button"
            disabled={busy || classLoadError || !classes.length}
            onClick={() => void assign()}
            className="min-h-11 rounded-xl bg-violet-700 px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Preparing…" : "Assign to class"}
          </button>
        ) : null}
      </header>
      {initialClassId ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Your class is ready. Preview this activity, then choose Assign to class. Your new class will be selected.</p> : null}
      {item.betaAvailable && item.status !== "published" ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Beta activity. Recordings are still being reviewed; listening practice
          may use device voice.
        </p>
      ) : null}
      {classLoadError ? (
        <p role="status" className="text-sm text-amber-800">
          Classes could not be loaded. Refresh before assigning; you can still
          preview.
        </p>
      ) : !classes.length ? (
        <Link
          href={newClassForLibraryHref(item.id, returnToStarter ? "first-lesson" : undefined)}
          className="block text-sm font-semibold text-violet-700 underline"
        >
          Create a class to assign this activity
        </Link>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800"
        >
          {error}
        </p>
      ) : null}
      <p className="text-xs text-stone-500">
        Student preview · answers and completion here do not change student
        progress.
      </p>
      {view ? (
        <LessonPlayer
          lessonId={`library-preview-${item.id}`}
          lessonTitle={item.title}
          screens={view.screens}
          mode="preview"
          previewAudience="published"
          previewFinishHref={backHref}
          previewFinishLabel={returnToStarter ? "Back to lesson plan" : "Back to library"}
        />
      ) : (
        <p className="rounded-xl border border-stone-200 bg-white p-5 text-sm text-stone-600">
          An interactive preview is not available for this format yet. Return to
          the library to make an editable copy.
        </p>
      )}
      {activityId ? (
        <AssignStudioActivityHomeworkOverlay
          key={activityId}
          open
          onClose={close}
          activityId={activityId}
          activityTitle={item.title}
          format={item.format}
          classes={classes}
          initialClassId={initialClassId}
        />
      ) : null}
    </main>
  );
}
