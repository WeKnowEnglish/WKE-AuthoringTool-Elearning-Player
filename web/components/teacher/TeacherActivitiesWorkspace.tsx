"use client";

import Link from "next/link";
import { BetaVocabularyGroups } from "./beta/BetaVocabularyGroups";
import { groupBetaVocabularyActivities, filterBetaVocabularyGroups } from "@/lib/teacher-access/beta-vocabulary-groups";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, Plus, BookOpen } from "lucide-react";
import type { StudioActivitySummary } from "@/lib/studio-activities/load";
import {
  assignableStudioHomeworkFormatLabel,
  isAssignableStudioHomeworkFormat,
} from "@/lib/class-homework/assignable-studio-formats";
import { AssignStudioActivityHomeworkOverlay } from "@/components/teacher/AssignStudioActivityHomeworkOverlay";

/** Private activity bank, independent of class rosters and Classroom Wall state. */
export function TeacherActivitiesWorkspace({
  betaTeacherId,
  activities: initialActivities,
  classes,
  initialActivityId,
  loadError = false,
  classLoadError = false,
}: {
  betaTeacherId?: string;
  activities: StudioActivitySummary[];
  classes: { id: string; title: string }[];
  initialActivityId?: string;
  loadError?: boolean;
  classLoadError?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState("");
  const [removed, setRemoved] = useState<string[]>([]);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [assignment, setAssignment] = useState<StudioActivitySummary | null>(
    null,
  );
  const activities = initialActivities.filter(
    (item) => !removed.includes(item.id),
  );
  const formats = [...new Set(activities.map((item) => item.format))];
  const grouped = betaTeacherId ? groupBetaVocabularyActivities(activities) : {groups:[],groupedIds:new Set<string>()};
  const visibleGroups = filterBetaVocabularyGroups(grouped.groups, query, format);
  const filtered = activities.filter(
    (item) =>
      !grouped.groupedIds.has(item.id) &&
      (!format || item.format === format) &&
      (!query.trim() ||
        item.title.toLowerCase().includes(query.trim().toLowerCase())),
  );

  async function remove(item: StudioActivitySummary) {
    if (
      !window.confirm(
        `Delete “${item.title}” from your activities? This cannot be undone.`,
      )
    )
      return;
    setRemovingId(item.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/studio/activities/${encodeURIComponent(item.id)}`,
        { method: "DELETE", credentials: "same-origin" },
      );
      if (!response.ok)
        throw new Error("Could not delete this activity. Try again.");
      setRemoved((ids) => [...ids, item.id]);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not delete this activity.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 py-5 sm:py-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            My activities
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Your saved work. Preview it or assign it to a class.
          </p>
        </div>
        <Link
          href="/teacher/beta/create"
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-violet-700 px-4 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Create activity
        </Link>
      </header>
      {loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm"
        >
          <p>Your activities could not be loaded.</p>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
              <span className="sr-only">Search my activities</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search saved activities"
                className="min-h-10 w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm"
              />
            </label>
            <label>
              <span className="sr-only">Activity type</span>
              <select
                value={format}
                onChange={(event) => setFormat(event.target.value)}
                className="min-h-10 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm sm:w-48"
              >
                <option value="">All activity types</option>
                {formats.map((value) => (
                  <option key={value} value={value}>
                    {assignableStudioHomeworkFormatLabel(value)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="text-xs text-stone-500">
            {filtered.length + visibleGroups.length}{" "}
            {filtered.length + visibleGroups.length === 1 ? "activity" : "activities"}
          </p>
          {classLoadError ? (
            <p role="status" className="text-sm text-amber-900">
              Classes could not load. Refresh before assigning; your activities
              are still available.
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-rose-800">
              {error}
            </p>
          ) : null}
          {betaTeacherId ? <BetaVocabularyGroups ownerId={betaTeacherId} groups={visibleGroups} knownSourceIds={grouped.groups.map(g=>g.source.id)} query={query} initialActivityId={initialActivityId} /> : null}
          {filtered.length || visibleGroups.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {filtered.map((item) => (
                <li
                  key={item.id}
                  className={`min-w-0 rounded-2xl border bg-white p-4 ${item.id === initialActivityId ? "border-violet-400 ring-2 ring-violet-100" : "border-stone-200"}`}
                >
                  <p className="text-xs text-stone-500">
                    {assignableStudioHomeworkFormatLabel(item.format)}
                  </p>
                  <h2 className="mt-1 break-words text-base font-semibold text-stone-900">
                    {item.title}
                  </h2>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <a
                      href={item.playPath}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold"
                    >
                      Preview
                      <span className="sr-only"> {item.title} (new tab)</span>
                    </a>
                    {isAssignableStudioHomeworkFormat(item.format) ? (
                      <button
                        type="button"
                        disabled={classLoadError || classes.length === 0}
                        onClick={() => setAssignment(item)}
                        className="rounded-lg bg-violet-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        Assign<span className="sr-only"> {item.title}</span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={removingId !== null}
                      onClick={() => void remove(item)}
                      className="ml-auto px-2 py-2 text-xs text-stone-500 underline disabled:opacity-50"
                    >
                      {removingId === item.id ? "Deleting…" : "Delete"}
                      <span className="sr-only"> {item.title}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-600">
              <p>
                {activities.length
                  ? "No activities match your search."
                  : "You have no saved activities yet."}
              </p>
              <Link
                href="/teacher/activity-builder/library"
                className="mt-3 inline-flex items-center gap-2 font-semibold text-violet-700"
              >
                <BookOpen className="h-4 w-4" />
                Find an activity in the library
              </Link>
            </div>
          )}
          {!classes.length && !classLoadError && activities.length ? (
            <p className="text-sm text-stone-600">
              <Link
                href="/teacher/classes/new"
                className="font-semibold text-violet-700 underline"
              >
                Create a class
              </Link>{" "}
              to assign your activities.
            </p>
          ) : null}
        </>
      )}
      {assignment ? (
        <AssignStudioActivityHomeworkOverlay
          open
          onClose={() => setAssignment(null)}
          activityId={assignment.id}
          activityTitle={assignment.title}
          format={assignment.format}
          classes={classes}
        />
      ) : null}
    </main>
  );
}
