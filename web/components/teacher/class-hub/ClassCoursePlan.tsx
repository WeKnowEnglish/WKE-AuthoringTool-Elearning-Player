"use client";

import Link from "next/link";
import { BookOpen, CalendarDays, ChevronRight, Layers, Plus } from "lucide-react";
import { useState } from "react";
import type { ClassLesson } from "@/lib/class-lessons/types";
import { courseLessonCopies, linkedCourseIds, nextPreparation, readyForTeaching, separatePlans, type ClassCoursePlanning } from "@/lib/class-lessons/course-planning";
import { deskMeetingLabel } from "@/lib/teacher/desk-schedule";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";
import styles from "./ClassCoursePlan.module.css";

const mapPath = "/teacher/libraries/course-map";
const emptyPlanning: ClassCoursePlanning = {maps:[],mapsFailed:false,meeting:null,schedule:"restricted",activeLessonId:null};
function planHref(mapId:string,classId:string,plannedId?:string) {
  const params=new URLSearchParams({classId});
  if(plannedId)params.set("lesson",plannedId);
  return mapPath+"/"+encodeURIComponent(mapId)+"?"+params;
}

function LessonRow({lesson,open,inRoom=false,compact=false}:{lesson:ClassLesson;open:()=>void;inRoom?:boolean;compact?:boolean}) {
  const materialCount=lesson.steps.filter(step=>step.kind!=="custom").length;
  return <button className={styles.lessonRow} type="button" onClick={open}>
    <div className={styles.rowText}><strong>{compact?"Open class lesson":lesson.title}</strong><div className={styles.rowMeta}>{lesson.durationMinutes} min · {lesson.steps.length} steps · {materialCount} material{materialCount===1?"":"s"}</div>
      {lesson.objective&&!compact?<span className={styles.objective}>{lesson.objective}</span>:null}</div>
    <span className={styles.badge} data-ready={readyForTeaching(lesson)||undefined}>{inRoom?"In classroom":readyForTeaching(lesson)?"Ready":"Draft"}{lesson.publishedAt?" · Shared":""}</span><ChevronRight size={18} aria-hidden/>
  </button>;
}
export function ClassCoursePlan({classId,archived,lessons,planning=emptyPlanning,onOpen,onPrepare,pending}:{
 classId:string;archived:boolean;lessons:ClassLesson[];planning?:ClassCoursePlanning;onOpen:(id:string)=>void;onPrepare:(mapId:string,revision:number,plannedId:string)=>void;pending:boolean;
}) {
  const linked=linkedCourseIds(lessons);
  const available=planning.maps.filter(map=>!map.archived);
  const [selectedMapId,setSelectedMapId]=useState("");
  const map=available.find(m=>m.id===selectedMapId) ?? available.find(m=>linked.has(m.id)) ?? null;
  const [showAllUnits,setShowAllUnits]=useState(false);
  const courseNext=map?nextPreparation(map,lessons):null;
  const standalone=separatePlans(planning.maps,lessons).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
  const inRoom=lessons.find(l=>l.id===planning.activeLessonId);
  const courseCount=map?.units.reduce((n,u)=>n+u.lessons.length,0) ?? 0;
  const prepared=map?.units.reduce((n,u)=>n+u.lessons.filter(l=>courseLessonCopies(lessons,map.id,l.id).some(readyForTeaching)).length,0)??0;
  const suggestedStandalone=standalone.find(l=>!readyForTeaching(l))??standalone.find(readyForTeaching);
  const allOtherCourseLessons=lessons.filter(l=>l.courseProvenance&&l.courseProvenance.mapId!==map?.id&&!standalone.some(s=>s.id===l.id));
  return <div className={styles.workspace}>
    <div className={styles.priority}>
    {planning.schedule!=="restricted"&&!archived?<section aria-label="Upcoming meeting" className={styles.meeting}>
      <CalendarDays size={19} aria-hidden/><div><strong>Next class meeting</strong><p>{planning.schedule==="unavailable"?"Schedule unavailable":planning.meeting?deskMeetingLabel(planning.meeting):"No meeting in the next 7 days"}</p></div>
      <Link className={styles.miniLink} href={classHubTabHref(classId,"schedule")}>Schedule</Link>
    </section>:null}
    {inRoom?<section className={styles.next}><div><span className={styles.kicker}>In the classroom</span><h3>{inRoom.title}</h3><p>Current room lesson</p></div><button className={styles.primary} onClick={()=>onOpen(inRoom.id)}>Open lesson</button></section>
      :courseNext&&!archived?<section className={styles.next}><div><span className={styles.kicker}>Next to prepare · {courseNext.unit.title}</span><h3>{courseNext.planned.title}</h3><p>{courseNext.planned.durationMinutes} min · {courseNext.planned.resourceCount} course resource references</p><span className={styles.note}>Suggested from the course order, not assigned to a meeting.</span></div>
        <button className={styles.primary} disabled={pending} onClick={()=>courseNext.copies.length?onOpen(courseNext.copies[0].id):onPrepare(map!.id,map!.revision,courseNext.planned.id)}>{courseNext.copies.length?"Open draft":"Prepare lesson"}</button></section>
      :!map&&suggestedStandalone&&!archived?<section className={styles.next}><div><span className={styles.kicker}>{readyForTeaching(suggestedStandalone)?"Ready lesson to choose":"Suggested next to prepare"}</span><h3>{suggestedStandalone.title}</h3><p>{suggestedStandalone.durationMinutes} min · not assigned to a meeting</p></div><button className={styles.primary} onClick={()=>onOpen(suggestedStandalone.id)}>Open lesson</button></section>:null}
    </div>
    <section className={styles.course} aria-label="Course sequence">
      <div className={styles.courseHeader}><div><h3><BookOpen size={20} aria-hidden/>Course sequence</h3><p>{linked.size? "Linked class lessons":"No course linked yet"}</p></div>{!archived?<Link className={styles.miniLink} href={mapPath+"?classId="+encodeURIComponent(classId)}><Plus size={16} aria-hidden/>New / choose course</Link>:null}</div>
      {planning.mapsFailed?<p className={styles.notice} role="status">Course maps could not be loaded. Existing class lessons remain available.</p>:null}
      {available.length>0?<label className={styles.selectCourse}>View course
        <select value={map?.id??""} onChange={e=>{setSelectedMapId(e.target.value);setShowAllUnits(false);}}>
          {!map?<option value="">Choose a saved course</option>:null}
          {available.map(m=><option key={m.id} value={m.id}>{m.title}{linked.has(m.id)?"":" (not linked)"}</option>)}
        </select></label>:null}
      {map?<><div className={styles.mapDetails}><div><span>{linked.has(map.id)? "Class lessons linked":"Preview only · not linked"} · {prepared}/{courseCount} ready</span></div>{!archived?<Link className={styles.miniLink} href={planHref(map.id,classId)}>Edit course</Link>:null}</div>
        {map.units.length===0?<p className={styles.notice}>Add units and lessons in the course editor to start a sequence.</p>:null}
        {map.units.map((unit,index)=><details className={styles.unit} key={unit.id+String(showAllUnits)} open={showAllUnits||index===0||courseNext?.unit.id===unit.id?true:undefined}>
          <summary><span><span className={styles.kicker}>Unit {index+1}</span><strong>{unit.title}</strong></span><span className={styles.rowMeta}>{unit.lessons.length} lesson{unit.lessons.length===1?"":"s"}</span></summary>
          {!unit.lessons.length?<p className={styles.notice}>No planned lessons yet.</p>:null}
          {unit.lessons.map((planned,j)=>{const copies=courseLessonCopies(lessons,map.id,planned.id);return <div className={styles.planned} key={planned.id}>
            <div className={styles.plannedTitle}><div><strong>{j+1}. {planned.title}</strong><p>{planned.durationMinutes} min · {planned.resourceCount} course reference{planned.resourceCount===1?"":"s"}</p></div><span className={styles.badge} data-ready={copies.some(readyForTeaching)||undefined}>{copies.some(readyForTeaching)?"Ready":copies.length?"Draft":"Not added"}</span></div>
            {planned.objective?<p className={styles.objective}>{planned.objective}</p>:null}
            {copies.map(lesson=><LessonRow key={lesson.id} lesson={lesson} inRoom={lesson.id===planning.activeLessonId} compact={copies.length===1&&lesson.title===planned.title} open={()=>onOpen(lesson.id)}/>)}
            {!archived?<div className={styles.rowActions}>{copies.length===0?<button className={styles.primary} type="button" disabled={pending} onClick={()=>onPrepare(map.id,map.revision,planned.id)}>Prepare lesson</button>:null}
              <Link className={styles.miniLink} href={planHref(map.id,classId,planned.id)}>{planned.resourceCount?"Course materials":"Add course materials"}</Link></div>:null}
          </div>;})}
        </details>)}
        {map.units.length>1?<button className={styles.miniLink} type="button" onClick={()=>setShowAllUnits(value=>!value)}>{showAllUnits?"Show priority units":"Expand all units"}</button>:null}
      </>:!planning.mapsFailed?<p className={styles.notice}>Build a course with units, objectives and resources. Preparing a course lesson links its saved plan to this class.</p>:null}
    </section>
    <div className={styles.other}>
    {allOtherCourseLessons.length>0?<section className={styles.course} aria-label="Other linked class lessons"><div className={styles.courseHeader}><h3>Other linked class lessons</h3></div>
      {allOtherCourseLessons.map(l=><LessonRow key={l.id} lesson={l} open={()=>onOpen(l.id)}/>)}</section>:null}
    <section className={styles.course} aria-label="Standalone class lessons"><div className={styles.courseHeader}><div><h3><Layers size={20} aria-hidden/>Standalone class lessons</h3><p>Independent plans and older course references</p></div></div>
      {standalone.length?standalone.map(l=><LessonRow key={l.id} lesson={l} open={()=>onOpen(l.id)}/>):<p className={styles.notice}>No standalone lesson plans yet.</p>}
    </section>
    </div>
  </div>;
}
