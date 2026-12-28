import { blankPlannedLesson, courseDocumentSchema, type CourseDocument, type CourseResource } from "./model";

export type QuickCourseEdit =
  | {kind:"rename_course";title:string}
  | {kind:"add_unit";unitId:string;title:string}
  | {kind:"rename_unit";unitId:string;title:string}
  | {kind:"add_lesson";unitId:string;plannedId:string;title:string;minutes:number}
  | {kind:"edit_lesson";unitId:string;plannedId:string;title:string;minutes:number}
  | {kind:"attach";unitId:string;plannedId:string;resourceId:string;resourceKind:CourseResource["kind"];sourceId:string}
  | {kind:"remove_material";unitId:string;plannedId:string;resourceId:string};
export type QuickMaterialOption=Pick<CourseResource,"kind"|"sourceId"|"title">;

function title(value:unknown) {
  if(typeof value!=="string" || !value.trim() || value.trim().length>120) throw new Error("Enter a title (1–120 characters).");
  return value.trim();
}
function minutes(value:unknown) {
  if(typeof value!=="number" || !Number.isInteger(value)||value<5||value>240) throw new Error("Choose 5–240 minutes.");
  return value;
}
/** Edit only the requested notebook field; leave curriculum goals, supports and links intact. */
export function applyQuickCourseEdit(original:CourseDocument,edit:QuickCourseEdit,verifiedMaterial?:QuickMaterialOption):CourseDocument {
  const doc=structuredClone(original);
  if(edit.kind==="rename_course")doc.title=title(edit.title);
  else if(edit.kind==="add_unit") {
    if(doc.units.some(u=>u.id===edit.unitId)) throw new Error("This unit already exists.");
    doc.units.push({id:edit.unitId,title:title(edit.title),outcome:"",archived:false,lessons:[]});
  } else {
    const unit=doc.units.find(u=>u.id===edit.unitId&&!u.archived);
    if(!unit)throw new Error("Unit no longer available.");
    if(edit.kind==="rename_unit")unit.title=title(edit.title);
    else if(edit.kind==="add_lesson") {
      if(doc.units.some(u=>u.lessons.some(l=>l.id===edit.plannedId)))throw new Error("This lesson already exists.");
      unit.lessons.push({...blankPlannedLesson(title(edit.title)),id:edit.plannedId,durationMinutes:minutes(edit.minutes)});
    } else {
      const lesson=unit.lessons.find(l=>l.id===edit.plannedId&&!l.archived);
      if(!lesson)throw new Error("Lesson no longer available.");
      if(edit.kind==="edit_lesson"){lesson.title=title(edit.title);lesson.durationMinutes=minutes(edit.minutes);}
      else if(edit.kind==="attach"){
        if(!verifiedMaterial||verifiedMaterial.kind!==edit.resourceKind||verifiedMaterial.sourceId!==edit.sourceId)throw new Error("Choose an available saved material.");
        if(lesson.resources.some(r=>r.kind===verifiedMaterial.kind&&r.sourceId===verifiedMaterial.sourceId))throw new Error("This material is already attached.");
        lesson.resources.push({id:edit.resourceId,...verifiedMaterial,purpose:"",selectedEntryIds:[]});
      } else if(edit.kind==="remove_material"){
        if(!lesson.resources.some(r=>r.id===edit.resourceId))throw new Error("Material no longer attached.");
        lesson.resources=lesson.resources.filter(r=>r.id!==edit.resourceId);
      } else throw new Error("Unknown notebook action.");
    }
  }
  return courseDocumentSchema.parse(doc);
}
