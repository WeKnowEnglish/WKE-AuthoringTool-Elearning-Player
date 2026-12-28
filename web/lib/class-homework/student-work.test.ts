import { describe, expect, it } from "vitest";
import type { StudentHomeworkCard } from "./types";
import { studentWorkGroups } from "./student-work";

const card=(id:string, overrides:Partial<StudentHomeworkCard>={}):StudentHomeworkCard=>({id,classId:"class",classTitle:"English",title:id,instructions:"",dueAt:null,status:"assigned",payload:{type:"external_note",body:"Read"},assignedAt:"2026-12-28T12:00:00Z",completedAt:null,...overrides});

describe("student inbox grouping",()=>{
  it("recommends earliest real due date including past-due assigned work, never completed/closed work",()=>{
    const rows=[card("undated"),card("future",{dueAt:"2027-01-01T00:00:00Z"}),card("finished",{completedAt:"2026-12-29T01:00:00Z",dueAt:"2026-12-10T00:00:00Z"}),card("past",{dueAt:"2026-12-12T00:00:00Z"}),card("closed",{status:"closed",dueAt:"2026-12-01T00:00:00Z"}),card("closed-finished",{status:"closed",completedAt:"2026-12-29T01:00:00Z"})];
    const result=studentWorkGroups(rows);
    expect(result.next?.id).toBe("past");
    expect(result.upcoming.map(row=>row.id)).toEqual(["future","undated"]);
    expect(result.completed.map(row=>row.id)).toEqual(["finished","closed-finished"]);
    expect(result.closed.map(row=>row.id)).toEqual(["closed"]);
    expect(rows.map(row=>row.id)).toEqual(["undated","future","finished","past","closed","closed-finished"]);
  });
  it("preserves all unfinished items beyond the initial visual limit and handles no eligible next",()=>{
    const rows=Array.from({length:9},(_,n)=>card(String(n)));
    expect(studentWorkGroups(rows).upcoming).toHaveLength(8);
    expect(studentWorkGroups([card("closed",{status:"closed"}),card("completed",{completedAt:"2026-12-29T12:00:00Z"})]).next).toBeNull();
  });
});
