"use client";

import { TeacherPanel } from "@/components/teacher/workspace/TeacherWorkspaceUI";
import { useEffect, useMemo, useState, useTransition } from "react";
import { backClassHub, navigateClassHub } from "@/lib/teacher/class-hub-history";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";
import Link from "next/link";
import { ClassLessonEditor } from "@/components/teacher/class-hub/ClassLessonEditor";
import {
  ClassVocabularyListsPanel,
  type ClassVocabularyListSummary,
} from "@/components/teacher/class-hub/ClassVocabularyListsPanel";
import { createClassLesson } from "@/lib/actions/class-lessons";
import {
  CLASS_LESSON_TEMPLATES,
  type ClassLessonTemplateKey,
} from "@/lib/class-lessons/templates";
import type {
  ClassLesson,
  LiveGameQuestionSetOption,
  StudioActivityOption,
} from "@/lib/class-lessons/types";

type Props = {
  classId: string;
  archived: boolean;
  lessons: ClassLesson[];
  studioActivities: StudioActivityOption[];
  liveGameSets: LiveGameQuestionSetOption[];
  vocabularyLists: ClassVocabularyListSummary[];
  initialLessonId?: string | null;
};

function formatUpdatedAt(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function CreateLessonTab({
  classId,
  archived,
  lessons: initialLessons,
  studioActivities,
  liveGameSets,
  vocabularyLists,
  initialLessonId = null,
}: Props) {
  const [lessons, setLessons] = useState(initialLessons);
  // The URL is the single source of truth for the selected editor. Retain
  // visited editors, so browser Back, Forward and the app's Back button do
  // not discard their in-memory drafts while this class stays mounted.
  const activeLessonId = initialLessonId;
  const [visitedLessonIds, setVisitedLessonIds] = useState<string[]>(activeLessonId ? [activeLessonId] : []);
  if (activeLessonId && !visitedLessonIds.includes(activeLessonId)) setVisitedLessonIds([...visitedLessonIds, activeLessonId]);
  const listHref = classHubTabHref(classId, "lesson");
  const lessonHref = (id: string) => `${listHref}&lessonId=${encodeURIComponent(id)}`;
  const viewing = (id: string | null) => {
    const url = new URL(window.location.href);
    return url.pathname === classHubTabHref(classId, "overview") && url.searchParams.get("tab") === "lesson" && url.searchParams.get("lessonId") === id;
  };
  const [showTemplates, setShowTemplates] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setLessons(initialLessons);
  }, [initialLessons]);

  const activeLesson = useMemo(
    () => lessons.find((lesson) => lesson.id === activeLessonId) ?? null,
    [activeLessonId, lessons],
  );

  const createLesson = (templateKey: ClassLessonTemplateKey) => {
    setError(null);
    startTransition(async () => {
      const result = await createClassLesson({ classId, templateKey });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setLessons((current) => [
        result.lesson,
        ...current.filter((item) => item.id !== result.lesson.id),
      ]);
      setShowTemplates(false);
      if (viewing(null)) navigateClassHub(classId, lessonHref(result.lesson.id));
    });
  };

  return <>
    {lessons.filter(lesson => visitedLessonIds.includes(lesson.id) || lesson.id === activeLessonId).map(lesson => (
      <div key={lesson.id} hidden={lesson.id !== activeLessonId}>
        <ClassLessonEditor
          lesson={lesson}
          archivedClass={archived}
          studioActivities={studioActivities}
          liveGameSets={liveGameSets}
          onClose={() => backClassHub(classId, listHref, true)}
          onSaved={(updatedLesson) => {
            setLessons((current) => current.map((item) => (item.id === updatedLesson.id ? updatedLesson : item)));
          }}
          onDuplicated={(newLesson) => {
            setLessons((current) => [newLesson, ...current.filter((item) => item.id !== newLesson.id)]);
            // Duplication is an editor command, not another navigation level.
            if (viewing(lesson.id)) navigateClassHub(classId, lessonHref(newLesson.id), true);
          }}
          onArchived={(archivedLessonId) => {
            setLessons((current) => current.filter((item) => item.id !== archivedLessonId));
            if (viewing(archivedLessonId)) navigateClassHub(classId, listHref, true);
          }}
        />
      </div>
    ))}
    {!activeLesson ? (
    <div className="space-y-4">
      <TeacherPanel className="">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Plan lesson
        </p>
        <h2 className="mt-1 text-xl font-bold text-neutral-900">
          Build a clear, teachable lesson
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-neutral-600">
          Start from a practical teaching template, add or create materials, then use the same
          sequence in Virtual Classroom.
        </p>
        {!archived ? (
          <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={() => setShowTemplates((current) => !current)}
            className="mt-4 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            {showTemplates ? "Close templates" : "New lesson"}
          </button>
          <Link href={`/teacher/libraries/course-map?classId=${classId}`} className="mt-4 rounded-lg border border-teal-300 px-4 py-2 text-sm font-bold text-teal-900">
            From course map
          </Link>
          </div>
        ) : (
          <p className="mt-3 text-sm text-amber-800">Unarchive the class to create lessons.</p>
        )}
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      </TeacherPanel>

      <ClassVocabularyListsPanel archived={archived} lists={vocabularyLists} />

      {showTemplates && !archived ? (
        <TeacherPanel className="bg-teal-50/50">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
            Choose a starting point
          </p>
          <h3 className="mt-1 text-lg font-bold text-neutral-900">Lesson templates</h3>
          <p className="mt-1 text-sm text-neutral-600">
            Templates create normal editable lessons. Remove, rename, or reorder any step.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {CLASS_LESSON_TEMPLATES.map((template) => (
              <button
                key={template.key}
                type="button"
                disabled={isPending}
                onClick={() => createLesson(template.key)}
                className="rounded-xl border border-neutral-200 bg-white p-3 text-left transition hover:border-teal-500 disabled:opacity-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-neutral-900">{template.name}</span>
                  {template.recommended ? (
                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-900">
                      Recommended
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  {template.description}
                </p>
                <p className="mt-2 text-[11px] font-semibold text-neutral-500">
                  {template.steps.length || "No"} prepared step
                  {template.steps.length === 1 ? "" : "s"} · {template.durationMinutes} minutes
                </p>
              </button>
            ))}
          </div>
        </TeacherPanel>
      ) : null}

      {lessons.length === 0 ? (
        <TeacherPanel className="border-dashed border-neutral-300 px-5 py-10 text-center">
          <p className="text-sm text-neutral-600">
            No lesson plans yet. Choose a template to plan the first one.
          </p>
        </TeacherPanel>
      ) : (
        <ul className="space-y-2">
          {lessons.map((lesson) => (
            <li key={lesson.id}>
              <button
                type="button"
                onClick={() => navigateClassHub(classId, lessonHref(lesson.id))}
                className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-left shadow-sm transition hover:border-neutral-400"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-neutral-900">{lesson.title}</h3>
                    <span
                      data-class-state={lesson.status === "ready" ? "success" : undefined}
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        lesson.status === "ready"
                          ? "bg-teal-100 text-teal-900"
                          : "bg-neutral-100 text-neutral-700"
                      }`}
                    >
                      {lesson.status === "ready" ? "Ready" : "Draft"}
                    </span>
                    {lesson.publishedAt ? (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-900">
                        On Classroom
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-neutral-600">
                    {lesson.steps.length} step{lesson.steps.length === 1 ? "" : "s"} · Updated{" "}
                    {formatUpdatedAt(lesson.updatedAt)}
                  </p>
                  {lesson.objective ? (
                    <p className="mt-1 line-clamp-1 text-xs text-neutral-500">
                      {lesson.objective}
                    </p>
                  ) : null}
                </div>
                <span className="text-sm font-semibold text-neutral-700">Edit →</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
    ) : null}
  </>;
}
