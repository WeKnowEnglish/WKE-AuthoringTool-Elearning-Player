import type { ClassLesson } from "./types";
import type { CourseMap, CourseResource } from "@/lib/course-map/model";
import type { DeskMeeting } from "@/lib/teacher/desk-schedule";

/** Only planning metadata; source contents stay in the authorized course editor. */
export type PlanningCourse = {
  id: string; title: string; revision: number; archived: boolean;
  units: { id: string; title: string; lessons: {
    id: string; title: string; durationMinutes: number; resourceCount: number; objective: string; materials?: Pick<CourseResource,"id"|"kind"|"sourceId"|"title">[];
  }[] }[];
};
export type ClassCoursePlanning = {
  maps: PlanningCourse[];
  mapsFailed: boolean;
  meeting: DeskMeeting | null;
  schedule: "loaded" | "unavailable" | "restricted";
  activeLessonId: string | null;
};
export function summarizePlanningCourse(map: CourseMap): PlanningCourse {
  return { id: map.id, title: map.document.title, revision: map.revision, archived: map.archived,
    units: map.document.units.filter(unit=>!unit.archived).map(unit=>({id:unit.id,title:unit.title,
      lessons:unit.lessons.filter(lesson=>!lesson.archived).map(lesson=>({id:lesson.id,title:lesson.title,durationMinutes:lesson.durationMinutes,
        resourceCount:lesson.resources.length,materials:lesson.resources.map(({id,kind,sourceId,title})=>({id,kind,sourceId,title})),objective:map.document.objectives.filter(objective=>lesson.objectiveIds.includes(objective.id)).map(objective=>objective.statement).join(" · ")}))})) };
}
export function courseLessonCopies(lessons: ClassLesson[], mapId: string, plannedLessonId: string) {
  return lessons.filter(lesson=>lesson.courseProvenance?.mapId===mapId && lesson.courseProvenance.plannedLessonId===plannedLessonId);
}
export function linkedCourseIds(lessons: ClassLesson[]) {
  return new Set(lessons.flatMap(lesson=>lesson.courseProvenance ? [lesson.courseProvenance.mapId] : []));
}
export function readyForTeaching(lesson: ClassLesson) {
  return lesson.status==="ready" && lesson.steps.length>0;
}
export function nextPreparation(course: PlanningCourse, lessons: ClassLesson[]) {
  for (const unit of course.units) for (const planned of unit.lessons) {
    const copies=courseLessonCopies(lessons,course.id,planned.id);
    if (!copies.some(readyForTeaching)) return {unit,planned,copies};
  }
  return null;
}
export function separatePlans(maps: PlanningCourse[], lessons: ClassLesson[]) {
  return lessons.filter(lesson=>!lesson.courseProvenance || !maps.some(map=>!map.archived && map.id===lesson.courseProvenance?.mapId && map.units.some(unit=>unit.lessons.some(planned=>planned.id===lesson.courseProvenance?.plannedLessonId))));
}
