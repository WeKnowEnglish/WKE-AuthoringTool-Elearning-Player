"use client";

import Link from "next/link";
import { BookOpen, CalendarDays, ChevronRight, Plus, Pencil, Paperclip, X } from "lucide-react";
import { useRef, useState, useTransition, type ReactNode } from "react";
import type { ClassLesson } from "@/lib/class-lessons/types";
import { courseLessonCopies, linkedCourseIds, nextPreparation, readyForTeaching, separatePlans, type ClassCoursePlanning, type PlanningCourse } from "@/lib/class-lessons/course-planning";
import { saveQuickCourse, findQuickCourseMaterials } from "@/lib/actions/course-map";
import type { QuickCourseEdit, QuickMaterialOption } from "@/lib/course-map/quick-edit";
import { resourceHref } from "@/lib/course-map/model";
import { deskMeetingLabel } from "@/lib/teacher/desk-schedule";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";
import styles from "./ClassCoursePlan.module.css";

const mapPath="/teacher/libraries/course-map";
const emptyPlanning:ClassCoursePlanning={maps:[],mapsFailed:false,meeting:null,schedule:"restricted",activeLessonId:null};
const planHref=(mapId:string,classId:string,plannedId?:string)=>mapPath+"/"+encodeURIComponent(mapId)+"?"+new URLSearchParams({classId,...(plannedId?{lesson:plannedId}:{})});
type Form={kind:"create"|"rename_course"|"add_unit"|"rename_unit"|"add_lesson"|"edit_lesson";title:string;id:string;unitId?:string;plannedId?:string;minutes:number};
const labelFor:Record<Form["kind"],string>={create:"New course",rename_course:"Rename course",add_unit:"New unit",rename_unit:"Rename unit",add_lesson:"New lesson",edit_lesson:"Edit lesson"};

function OtherLesson({lesson,onOpen}:{lesson:ClassLesson;onOpen:()=>void}) {
 return <button type="button" className={styles.otherLesson} onClick={onOpen}><span>{lesson.title}</span><span className={styles.muted}>{readyForTeaching(lesson)?"Ready":"Draft"}</span><ChevronRight size={16} aria-hidden/></button>;
}

export function ClassCoursePlan({classId,archived,lessons,planning=emptyPlanning,onOpen,onPrepare,pending,standaloneTools}:{
 classId:string;archived:boolean;lessons:ClassLesson[];planning?:ClassCoursePlanning;onOpen:(id:string)=>void;onPrepare:(mapId:string,revision:number,plannedId:string)=>void;pending:boolean;standaloneTools?:ReactNode;
}) {
 const [savedMaps,setSavedMaps]=useState<PlanningCourse[]>([]);
 const maps=[...planning.maps.filter(row=>!savedMaps.some(saved=>saved.id===row.id&&saved.revision>=row.revision)),
   ...savedMaps.filter(saved=>!planning.maps.some(row=>row.id===saved.id&&row.revision>saved.revision))];
 const linked=linkedCourseIds(lessons);
 const available=maps.filter(map=>!map.archived);
 const [selectedMapId,setSelectedMapId]=useState("");
 const map=available.find(row=>row.id===selectedMapId)??available.find(row=>linked.has(row.id))??null;
 const next=map?nextPreparation(map,lessons):null;
 const [selectedUnitId,setSelectedUnitId]=useState("");
 const unit=map?.units.find(u=>u.id===selectedUnitId)??next?.unit??map?.units[0];
 const [chooser,setChooser]=useState(false);
 const [form,setForm]=useState<Form|null>(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [saving,startSave]=useTransition();
 const [drawer,setDrawer]=useState<string|null>(null);
 const [picker,setPicker]=useState(false);
 const [query,setQuery]=useState("");
 const [options,setOptions]=useState<QuickMaterialOption[]>([]);
 const [searching,startSearch]=useTransition();
 const searchGeneration=useRef(0);
 const busy=saving||pending;
 const standalone=separatePlans(maps,lessons).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 const other=lessons.filter(l=>l.courseProvenance&&l.courseProvenance.mapId!==map?.id&&!standalone.some(s=>s.id===l.id));
 const inRoom=lessons.find(l=>l.id===planning.activeLessonId);
 const materialLesson=unit?.lessons.find(l=>l.id===drawer);

 function changeSelection(id:string){
   setSelectedMapId(id);setSelectedUnitId("");setChooser(false);setForm(null);setDrawer(null);setPicker(false);setError("");setNotice("");searchGeneration.current++;
 }
 function begin(kind:Form["kind"],title="",unitId?:string,plannedId?:string,minutes=45){
   setForm({kind,title,unitId,plannedId,minutes,id:crypto.randomUUID()});setError("");setNotice("");
 }
 function save(edit:QuickCourseEdit|null,create?:Form){
   if(busy||archived||(!map&&!create))return;
   setError("");setNotice("");
   startSave(async()=>{
     try{
       const result=await saveQuickCourse(create?{id:create.id,expectedRevision:0,createTitle:create.title}:{id:map!.id,expectedRevision:map!.revision,edit:edit!});
       if(!result.ok){setError(result.error);return;}
       const saved=result.course;
       setSavedMaps(rows=>[saved,...rows.filter(row=>row.id!==saved.id)]);
       setSelectedMapId(saved.id);
       if(create){setChooser(false);setSelectedUnitId("");}
       if(edit?.kind==="add_unit")setSelectedUnitId(edit.unitId);
       setForm(null);setNotice("Saved");
       if(edit?.kind==="attach"||edit?.kind==="remove_material"){setPicker(false);setOptions([]);}
     }catch{setError("Connection interrupted. Reload before retrying to check whether the change was saved.");}
   });
 }
 function submit(e:React.FormEvent){
   e.preventDefault();if(!form)return;
   switch(form.kind){
    case "create":save(null,form);break;
    case "rename_course":save({kind:form.kind,title:form.title});break;
    case "add_unit":save({kind:form.kind,unitId:form.id,title:form.title});break;
    case "rename_unit":save({kind:form.kind,unitId:form.unitId!,title:form.title});break;
    case "add_lesson":save({kind:form.kind,unitId:form.unitId!,plannedId:form.id,title:form.title,minutes:form.minutes});break;
    case "edit_lesson":save({kind:form.kind,unitId:form.unitId!,plannedId:form.plannedId!,title:form.title,minutes:form.minutes});break;
   }
 }
 function loadMaterials(plannedId:string,text:string){
   if(!map)return;
   const generation=++searchGeneration.current;setError("");setPicker(true);setOptions([]);
   startSearch(async()=>{
     try{const result=await findQuickCourseMaterials({mapId:map.id,plannedId,query:text});
       if(searchGeneration.current!==generation)return;
       if(result.ok)setOptions(result.materials);else setError(result.error);
     }catch{if(searchGeneration.current===generation)setError("Could not load materials. Retry.");}
   });
 }
 const nextInUnit=next?.unit.id===unit?.id?next?.planned.id:null;
 return <div className={styles.notebook}>
   <section className={styles.course} aria-label="Course sequence">
    <header className={styles.courseHeader}><div className={styles.courseTitle}><BookOpen size={23} aria-hidden/><div><h2>{map?.title??"Your course"}</h2>{map&&!linked.has(map.id)?<span className={styles.muted}>Not linked to class yet</span>:null}</div></div>
      {!archived?<div className={styles.buttons}><button className={styles.secondary} type="button" onClick={()=>setChooser(v=>!v)} aria-expanded={chooser} disabled={busy}>Choose</button>{map?<button className={styles.iconButton} type="button" aria-label="Rename course" onClick={()=>begin("rename_course",map.title)} disabled={busy}><Pencil size={17}/></button>:null}</div>:null}
    </header>
    {chooser||(!map&&!archived)?<div className={styles.chooser}>
      <label className={styles.field}>Saved courses<select value={map?.id??""} disabled={busy} onChange={e=>changeSelection(e.target.value)}><option value="" disabled>Choose a course</option>{available.map(row=><option key={row.id} value={row.id}>{row.title}{linked.has(row.id)?"":" (not linked)"}</option>)}</select></label>
      {!archived?<button type="button" disabled={busy} className={map?styles.secondary:styles.primary} onClick={()=>begin("create")}><Plus size={16} aria-hidden/>New course</button>:null}
    </div>:null}
    {planning.mapsFailed?<p role="status" className={styles.muted}>Courses unavailable. Your other class lessons are below.</p>:null}
    {form?<form className={styles.form} onSubmit={submit}><h3>{labelFor[form.kind]}</h3><label className={styles.field}>Title<input autoFocus value={form.title} required maxLength={120} disabled={busy} onChange={e=>setForm({...form,title:e.target.value})}/></label>
      {form.kind==="add_lesson"||form.kind==="edit_lesson"?<label className={styles.field}>Minutes<input type="number" min={5} max={240} required value={form.minutes} disabled={busy} onChange={e=>setForm({...form,minutes:Number(e.target.value)})}/></label>:null}
      <div className={styles.buttons}><button type="submit" disabled={busy} className={styles.primary}>{saving?"Saving…":"Save"}</button><button type="button" disabled={busy} className={styles.secondary} onClick={()=>setForm(null)}>Cancel</button></div>
    </form>:null}
    {error?<p role="alert" className={styles.error}>{error} <button type="button" className={styles.textButton} onClick={()=>window.location.reload()}>Reload</button></p>:null}
    {notice?<p role="status" className={styles.saved}>{notice}</p>:null}
    {map?<div className={styles.book}>
      <div className={styles.units}>
        <div className={styles.unitHeading}><h3>Units</h3>{!archived?<button type="button" aria-label="Add unit" disabled={busy} className={styles.iconButton} onClick={()=>begin("add_unit")}><Plus size={18}/></button>:null}</div>
        <div className={styles.unitTabs} role="group" aria-label="Course units">{map.units.map((u,i)=><button type="button" key={u.id} aria-pressed={u.id===unit?.id} disabled={busy} className={styles.unitTab} onClick={()=>{setSelectedUnitId(u.id);setDrawer(null);setPicker(false);setForm(null);setError("");searchGeneration.current++;}}><span>{i+1}</span>{u.title}</button>)}</div>
        {!map.units.length&&!archived?<button type="button" className={styles.primary} disabled={busy} onClick={()=>begin("add_unit")}>Add first unit</button>:null}
        {!archived?<Link className={styles.advancedDesktop} href={planHref(map.id,classId)}>Advanced course editor <ChevronRight size={14}/></Link>:null}
      </div>
      <div className={styles.unitBody}>
       {unit?<><header className={styles.unitHeader}><h3>{unit.title}</h3>{!archived?<button type="button" disabled={busy} className={styles.iconButton} aria-label="Rename unit" onClick={()=>begin("rename_unit",unit.title,unit.id)}><Pencil size={16}/></button>:null}{!archived?<button type="button" disabled={busy} className={nextInUnit?styles.secondary:styles.primary} onClick={()=>begin("add_lesson","",unit.id)}><Plus size={16} aria-hidden/>Add lesson</button>:null}</header>
        {next&&next.unit.id!==unit.id&&!archived?<button type="button" className={styles.nextJump} onClick={()=>{setSelectedUnitId(next.unit.id);setDrawer(null);setPicker(false);}}>Next to prepare: {next.planned.title} <ChevronRight size={16}/></button>:null}
        {unit.lessons.map((planned,index)=>{const copies=courseLessonCopies(lessons,map.id,planned.id);const current=copies.find(l=>l.id===planning.activeLessonId)??copies.find(readyForTeaching)??copies[0];const highlighted=nextInUnit===planned.id&&!archived;return <article key={planned.id} className={styles.lesson} data-next={highlighted||undefined}>
          <div className={styles.lessonMain}><span className={styles.number}>{index+1}</span><div className={styles.lessonText}>{highlighted?<span className={styles.kicker}>Next to prepare</span>:null}<h4>{planned.title}</h4><span className={styles.muted}>{planned.durationMinutes} min{current?" · "+(current.id===planning.activeLessonId?"In class":readyForTeaching(current)?"Ready":"Draft"):""}</span></div>
            {current||!archived?<button type="button" disabled={busy} className={highlighted?styles.primary:styles.secondary} onClick={()=>current?onOpen(current.id):onPrepare(map.id,map.revision,planned.id)}>{current?"Open":"Prepare lesson"}</button>:null}</div>
          <div className={styles.lessonTools}><button type="button" className={styles.materialButton} aria-expanded={drawer===planned.id} onClick={()=>{setDrawer(drawer===planned.id?null:planned.id);setPicker(false);setOptions([]);setError("");searchGeneration.current++;}}><Paperclip size={16} aria-hidden/>{planned.resourceCount?planned.resourceCount+" material"+(planned.resourceCount===1?"":"s"):"Materials"}</button>{!archived?<button type="button" disabled={busy} className={styles.textButton} onClick={()=>begin("edit_lesson",planned.title,unit.id,planned.id,planned.durationMinutes)}>Edit</button>:null}{copies.length>1?<details><summary>Other copies ({copies.length-1})</summary>{copies.filter(l=>l.id!==current?.id).map(l=><OtherLesson key={l.id} lesson={l} onOpen={()=>onOpen(l.id)}/>)}</details>:null}</div>
          {drawer===planned.id?<div className={styles.materialDrawer}>
            {(planned.materials??[]).length?<ul className={styles.chips}>{planned.materials!.map(material=><li key={material.id}><a href={resourceHref(material)} target="_blank" rel="noopener noreferrer">{material.title||material.kind}</a>{!archived?<button className={styles.remove} type="button" disabled={busy} aria-label={"Remove "+material.title} onClick={()=>save({kind:"remove_material",unitId:unit.id,plannedId:planned.id,resourceId:material.id})}><X size={13}/></button>:null}</li>)}</ul>:<p className={styles.muted}>No course materials attached.</p>}
            {!archived?<div className={styles.buttons}><button type="button" disabled={busy||searching} className={styles.secondary} onClick={()=>{setQuery("");loadMaterials(planned.id,"");}}><Plus size={15}/>Add existing</button><Link className={styles.secondary} href="/teacher/beta/create" target="_blank" rel="noopener noreferrer">Create material ↗</Link><Link className={styles.advanced} href={planHref(map.id,classId,planned.id)}>Advanced materials</Link></div>:null}
            {picker&&materialLesson?.id===planned.id?<div className={styles.picker}><form className={styles.search} onSubmit={e=>{e.preventDefault();loadMaterials(planned.id,query);}}><input aria-label="Find materials" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find materials"/><button type="submit" disabled={searching||busy} className={styles.secondary}>{searching?"Loading…":"Search / refresh"}</button></form>
              {!searching&&!options.length?<p className={styles.muted}>No matching saved materials.</p>:null}
              <ul>{options.map(item=><li key={item.kind+item.sourceId}><button type="button" className={styles.pickItem} disabled={busy} onClick={()=>save({kind:"attach",unitId:unit.id,plannedId:planned.id,resourceId:crypto.randomUUID(),resourceKind:item.kind,sourceId:item.sourceId})}><span>{item.title}<small>{item.kind.replaceAll("_"," ")}</small></span><Plus size={17}/></button></li>)}</ul><button type="button" className={styles.textButton} onClick={()=>{setPicker(false);searchGeneration.current++;}}>Close</button>
            </div>:null}
          </div>:null}
        </article>;})}
        {unit.lessons.length===0?<div className={styles.empty}>Add your first lesson using the button above.</div>:null}
       </>:<div className={styles.empty}>Add a unit to start planning.</div>}
      </div>
    </div>:null}
   </section>
   <details className={styles.secondaryPanel} open={!map||undefined}>
     <summary>Other class lessons <span>{standalone.length+other.length}</span></summary>
     {inRoom?<OtherLesson lesson={inRoom} onOpen={()=>onOpen(inRoom.id)}/>:null}
     {[...standalone,...other].filter(l=>l.id!==inRoom?.id).map(l=><OtherLesson key={l.id} lesson={l} onOpen={()=>onOpen(l.id)}/>)}
     {standaloneTools}
   </details>
   {planning.schedule!=="restricted"&&!archived?<details className={styles.secondaryPanel}><summary><CalendarDays size={17} aria-hidden/>Schedule</summary><p className={styles.muted}>{planning.schedule==="unavailable"?"Schedule unavailable":planning.meeting?deskMeetingLabel(planning.meeting):"No meeting in the next 7 days"}</p><Link className={styles.secondary} href={classHubTabHref(classId,"schedule")}>Open schedule</Link></details>:null}
   {!archived?<div className={styles.buttons}>{map?<Link className={styles.advancedMobile} href={planHref(map.id,classId)}>Advanced course editor <ChevronRight size={14}/></Link>:null}<Link className={styles.advanced} href={mapPath+"?classId="+encodeURIComponent(classId)}>All course maps <ChevronRight size={14}/></Link></div>:null}
 </div>;
}
