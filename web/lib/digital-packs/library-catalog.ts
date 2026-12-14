import { COMMUNICATION_PACKS } from "./communication-catalog";

const startingPacks = [
  {
    packId:"morning-routines-v1", name:"Morning Routines", cefr:"A1",
    summary:"Listen to two mornings, put actions in order and describe getting ready for school.",
    companionPath:"/resources/daily-routines", practicePath:"/resources/daily-routines/morning-routines",
    teacherPath:"/teacher/activity-builder/morning-routines",
  },
  {
    packId:"day-in-my-life-v1", name:"A Day in My Life", cefr:"A1",
    summary:"Compare weekdays and weekends, then describe a whole day using time and frequency words.",
    companionPath:"/resources/daily-routines", practicePath:"/resources/daily-routines/a-day-in-my-life",
    teacherPath:"/teacher/activity-builder/a-day-in-my-life",
  },
  {
    packId:"school-things-v1", name:"School Things", cefr:"A1",
    summary:"Name school supplies and practise asking to borrow, use and return them.",
    companionPath:"/resources/school-things", practicePath:"/resources/school-things/borrow-and-return",
    teacherPath:"/teacher/activity-builder/school-things",
  },
] as const;

export const WKE_DIGITAL_LIBRARY_PACKS = [...startingPacks, ...Object.values(COMMUNICATION_PACKS)] as const;
