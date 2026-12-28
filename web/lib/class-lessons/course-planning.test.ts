import { describe,it,expect } from "vitest";
import { courseLessonCopies, linkedCourseIds, nextPreparation, separatePlans, summarizePlanningCourse, type PlanningCourse } from "./course-planning";
import type { ClassLesson } from "./types";
import { blankCourse, type CourseMap } from "@/lib/course-map/model";
const map:PlanningCourse={id:"map",title:"English",revision:2,archived:false,units:[{id:"unit",title:"Food",lessons:[{id:"a",title:"Fruit",durationMinutes:20,resourceCount:2,objective:"Name fruit"},{id:"b",title:"Market",durationMinutes:30,resourceCount:0,objective:"Ask prices"}]}]};
const lesson=(id:string,planned:string|null,status:"draft"|"ready",hasSteps=true)=>({id,title:id,status,steps:hasSteps?[{}]:[],courseProvenance:planned?{mapId:"map",plannedLessonId:planned}:null} as ClassLesson);
describe("course-first class planning",()=>{
  it("maps only real provenance and retains duplicate imported copies",()=>{
    const lessons=[lesson("one","a","ready"),lesson("two","a","draft"),lesson("free",null,"ready")];
    expect([...linkedCourseIds(lessons)]).toEqual(["map"]);
    expect(courseLessonCopies(lessons,"map","a").map(l=>l.id)).toEqual(["one","two"]);
  });
  it("suggests the first unprepared item, not the last edited plan or a scheduled meeting",()=>{
    expect(nextPreparation(map,[lesson("one","a","ready"),lesson("two","b","draft")])?.planned.id).toBe("b");
    expect(nextPreparation(map,[lesson("a","a","ready",false),lesson("b","b","ready")])?.planned.id).toBe("a");
    expect(nextPreparation(map,[lesson("a","a","ready"),lesson("b","b","ready")])).toBeNull();
  });
  it("does not hide standalone, archived-course or removed course lessons",()=>{
    const lessons=[lesson("one","a","ready"),lesson("old","removed","draft"),lesson("free",null,"draft")];
    expect(separatePlans([map],lessons).map(l=>l.id)).toEqual(["old","free"]);
    expect(separatePlans([{...map,archived:true}],lessons)).toEqual(lessons);
    expect(separatePlans([],lessons)).toEqual(lessons);
  });
  it("projects the course summary without leaking teacher identifiers or full resource contents",()=>{
    const original={id:"map",teacherId:"teacher",archived:false,revision:1,document:blankCourse("English"),sourceRevisions:{},updatedAt:""} as CourseMap;
    expect(summarizePlanningCourse(original)).toEqual({id:"map",title:"English",archived:false,revision:1,units:[]});
  });
});
