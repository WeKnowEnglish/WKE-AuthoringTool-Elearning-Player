import { hasDigitalMediaSource } from "./media-test-support";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WHOLE_DAY as pack } from "./day-in-my-life";
import { MORNING_ROUTINES } from "./morning-routines";
import { buildDigitalLearningTrack } from "./to-learning-track";
import { freezeStudioActivityHomeworkPayload } from "@/lib/class-homework/freeze-studio-activity";
import { spacePackToLessonScreens } from "@/lib/teacher-space/pack-to-screens";

describe("A Day in My Life digital pack", () => {
  it("extends the morning pack with the three source lessons and the final improvement", () => {
    expect(pack.lessons.map(l => l.title)).toEqual(["From Morning to Night", "Weekdays and Weekends", "My Day, My Way"]);
    expect(pack.lessons.map(l => l.activities.length)).toEqual([4,4,4]);
    expect(pack.cards["go-to-school"]).toEqual(MORNING_ROUTINES.cards["go-to-school"]);
    expect(pack.lessons[2]!.activities[2]).toMatchObject({kind:"response",instruction:expect.stringMatching(/60–75 seconds.*9–11 linked sentences/)});
    expect(pack.lessons[2]!.activities[3]).toMatchObject({kind:"response",fields:expect.arrayContaining([["revision","My revised section"]])});
  });
  it("includes all media, unambiguous selected answers and unique note keys", () => {
    const media=(src:string)=>expect(hasDigitalMediaSource(src),src).toBe(true);
    const fields:string[]=[];
    for(const c of Object.values(pack.cards)){media(c.audio);media(c.image);expect(c.alt).toBeTruthy();}
    for(const a of pack.lessons.flatMap(l=>l.activities)){
      switch (a.kind) {
        case "study":
          for (const id of a.cards) expect(pack.cards[id]).toBeTruthy();
          expect(new Set(a.cards).size).toBe(12);
          break;
        case "quiz":
          for (const q of a.items){
            expect(new Set(q.options).size).toBe(q.options.length);
            expect(q.options.filter(s=>s===q.correct)).toHaveLength(1);
            if(q.image)expect(pack.cards[q.image]).toBeTruthy();
            if(q.audio){media(q.audio);expect(q.transcript).toBeTruthy();}
          }
          break;
        case "sequence":
          for (const s of a.items){
            expect(s.order).toEqual(["go-home","do-homework","have-dinner","read-a-book","go-to-bed"]);
            for(const id of s.order) expect(pack.cards[id]).toBeTruthy();
            expect(s.transcript).toContain("Finally, I go to bed");
            media(s.audio);
          }
          break;
        case "tiles":
          for(const t of a.items){
            expect([...t.bank].sort()).toEqual([...t.order].sort());
            expect(t.bank).not.toEqual(t.order);
          }
          break;
        default:
          fields.push(...a.fields.map(([id])=>id));
      }
    }
    expect(new Set(fields).size).toBe(fields.length);
  });
  it.each([["complete",32,12],["day-parts",12,4],["weekday-weekend",13,4],["my-day",7,4]] as const)(
    "converts and freezes %s for the existing classroom workflow", (id,count,beats)=>{
      const track=buildDigitalLearningTrack(pack,id);
      expect(track.screens).toHaveLength(count);
      expect(track.beat_plan).toHaveLength(beats);
      let cursor=0;
      for(const beat of track.beat_plan){
        expect(beat.screenStart).toBe(cursor);
        cursor+=beat.screenCount;
        expect(beat.screenEnd).toBe(cursor);
      }
      expect(cursor).toBe(count);
      const frozen=freezeStudioActivityHomeworkPayload({activityId:"synthetic-day-pack",format:"learning_track",pack:track});
      expect(frozen.screenCount).toBe(count);
      const player=spacePackToLessonScreens(frozen.format,frozen.pack,frozen.activityId);
      expect(player.screens).toHaveLength(count);
      if(id==="complete"){
        const nativeText=JSON.stringify(frozen.pack);
        expect(nativeText).toContain("/mai-and-alex.mp3");
        expect(nativeText).toContain("nine");
        expect(nativeText).toContain("What changed");
      }
    }
  );
});
