import {describe,it,expect} from "vitest";
import {blankCourse,blankPlannedLesson} from "./model";
import {applyQuickCourseEdit} from "./quick-edit";
const id=(n:number)=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
function course(){
 const doc=blankCourse("Original");
 doc.outcomes="Keep the advanced goals";
 doc.targets=[{id:id(10),type:"word",key:"apple",label:"Apple"}];
 doc.units=[{id:id(1),title:"Food",outcome:"Keep outcome",archived:false,lessons:[{...blankPlannedLesson("Market"),id:id(2),support:"Keep differentiation",targets:[{targetId:id(10),role:"introduce"}]}]}];
 return doc;
}
describe("quick course notebook edits",()=>{
 it("adds and renames without removing advanced fields",()=>{
  const original=course();
  const renamed=applyQuickCourseEdit(original,{kind:"rename_course",title:"Updated"});
  expect(renamed.title).toBe("Updated");
  expect(renamed.units).toEqual(original.units);
  const newUnit=applyQuickCourseEdit(renamed,{kind:"add_unit",unitId:id(3),title:"Town"});
  const newLesson=applyQuickCourseEdit(newUnit,{kind:"add_lesson",unitId:id(3),plannedId:id(4),title:"Directions",minutes:30});
  expect(newLesson.units[0]).toEqual(original.units[0]);expect(newLesson.units[1].lessons[0].durationMinutes).toBe(30);
  expect(original.units).toHaveLength(1);
 });
 it("edits only selected lesson and validates duration and ids",()=>{
  const doc=course(), changed=applyQuickCourseEdit(doc,{kind:"edit_lesson",unitId:id(1),plannedId:id(2),title:"Shopping",minutes:20});
  expect(changed.units[0].lessons[0]).toMatchObject({title:"Shopping",durationMinutes:20,support:"Keep differentiation",targets:doc.units[0].lessons[0].targets});
  expect(()=>applyQuickCourseEdit(doc,{kind:"add_lesson",unitId:id(1),plannedId:id(2),title:"Duplicate",minutes:5})).toThrow();
  expect(()=>applyQuickCourseEdit(doc,{kind:"edit_lesson",unitId:id(1),plannedId:id(2),title:"Invalid",minutes:1})).toThrow();
 });
 it("requires server-verified material, prevents duplicate and removes only selected reference",()=>{
  const doc=course(), edit={kind:"attach" as const,unitId:id(1),plannedId:id(2),resourceId:id(3),resourceKind:"activity" as const,sourceId:id(4)};
  expect(()=>applyQuickCourseEdit(doc,edit)).toThrow("Choose an available");
  const material={kind:"activity" as const,sourceId:id(4),title:"Market quiz"};
  const updated=applyQuickCourseEdit(doc,edit,material);
  expect(updated.units[0].lessons[0].resources[0]).toMatchObject(material);
  expect(()=>applyQuickCourseEdit(updated,{...edit,resourceId:id(5)},material)).toThrow("already attached");
  const removed=applyQuickCourseEdit(updated,{kind:"remove_material",unitId:id(1),plannedId:id(2),resourceId:id(3)});
  expect(removed).toEqual(doc);
 });
});
