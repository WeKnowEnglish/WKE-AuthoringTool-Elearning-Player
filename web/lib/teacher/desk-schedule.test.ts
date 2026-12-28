import { describe, expect, it } from "vitest";
import { buildDeskMeetings, chooseDeskClass } from "./desk-schedule";
import type { ClassMeetingSlot } from "@/lib/class-schedule/types";
const now = new Date("2026-12-28T08:00:00Z");
const weekly = {id:"weekly",classId:"one",teacherId:"teacher",weekday:1,startTime:"10:00",timezone:"UTC",durationMinutes:45} satisfies ClassMeetingSlot;

describe("teaching desk calendar",()=>{
  it("orders real weekly and trial times for the next week, excludes other classes and invalid/expired times",()=>{
    const meetings = buildDeskMeetings([weekly,{...weekly,id:"not-owned",classId:"elsewhere"}], [
      {id:"trial",class_id:"two",starts_at:"2026-12-28T09:00:00Z",timezone:"UTC"},
      {id:"expired",class_id:"two",starts_at:"2026-12-27T10:00:00Z",timezone:"UTC"},
      {id:"late",class_id:"two",starts_at:"2027-02-01T10:00:00Z",timezone:"UTC"},
      {id:"unowned",class_id:"outside",starts_at:"2026-12-28T08:00:01Z",timezone:"UTC"},
    ],["one","two"],now);
    expect(meetings.map(row=>row.id)).toEqual(["trial","weekly"]);
    expect(chooseDeskClass(["one","two"],meetings)).toBe("two");
    expect(chooseDeskClass(["one","two"],meetings,"one")).toBe("one");
    expect(chooseDeskClass(["one","two"],meetings,"outside")).toBe("two");
  });
  it("never invents a scheduled class when no meetings are loaded",()=>{
    expect(buildDeskMeetings([],[],["one"],now)).toEqual([]);
    expect(chooseDeskClass([],[],"outside")).toBeNull();
  });
});
