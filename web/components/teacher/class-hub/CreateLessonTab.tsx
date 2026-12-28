"use client";

import styles from "./ClassHub.module.css";
import { TeacherPanel } from "@/components/teacher/workspace/TeacherWorkspaceUI";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { backClassHub, navigateClassHub } from "@/lib/teacher/class-hub-history";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";
import { ClassLessonEditor } from "@/components/teacher/class-hub/ClassLessonEditor";
import {
  ClassVocabularyListsPanel,
  type ClassVocabularyListSummary,
} from "@/components/teacher/class-hub/ClassVocabularyListsPanel";
import { ClassCoursePlan } from "./ClassCoursePlan";
import type { ClassCoursePlanning } from "@/lib/class-lessons/course-planning";
import { createLessonFromCourseMap } from "@/lib/actions/course-map";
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
  coursePlanning?: ClassCoursePlanning;
  studioActivities: StudioActivityOption[];
  liveGameSets: LiveGameQuestionSetOption[];
  vocabularyLists: ClassVocabularyListSummary[];
  initialLessonId?: string | null;
};

export function CreateLessonTab({
  classId,
  archived,
  lessons: initialLessons,
  coursePlanning,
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
  const importOperations = useRef(new Map<string,string>());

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

  const prepare = (mapId:string, revision:number, plannedLessonId:string) => {
    if (archived || isPending) return;
    const key = [mapId,revision,plannedLessonId].join(":");
    const op = importOperations.current.get(key) ?? crypto.randomUUID();
    importOperations.current.set(key,op); setError(null);
    startTransition(async()=>{
      try {
        const result=await createLessonFromCourseMap({operationId:op,mapId,revision,plannedLessonId,classId,includeLesson:true});
        if(!result.ok){setError(result.error);return;}
        if(!result.lesson){setError("Lesson saved but could not be loaded. Retry to recover the same draft.");return;}
        const lesson=result.lesson;
        setLessons(current=>[lesson,...current.filter(item=>item.id!==lesson.id)]);
        if(viewing(null))navigateClassHub(classId,lessonHref(lesson.id));
      } catch {setError("Connection interrupted. Retry to recover the same draft.");}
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
    <div className={styles.lessonOverview} hidden={Boolean(activeLesson)}>
      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null}
      <ClassCoursePlan classId={classId} archived={archived} lessons={lessons} planning={coursePlanning} onOpen={id=>navigateClassHub(classId,lessonHref(id))} onPrepare={prepare} pending={isPending} standaloneTools={<>
      <section className={styles.lessonActions} aria-label="Lesson actions">{!archived ? (
          <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={() => setShowTemplates((current) => !current)}
            className={styles.launchPrimary} aria-expanded={showTemplates}
          >
            {showTemplates ? "Close templates" : "New standalone lesson"}
          </button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-amber-800">Unarchive the class to create lessons.</p>
        )}

      </section>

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

      <ClassVocabularyListsPanel archived={archived} lists={vocabularyLists} />
      </>} />
    </div>
  </>;
}
