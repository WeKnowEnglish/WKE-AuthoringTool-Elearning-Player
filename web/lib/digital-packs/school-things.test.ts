import { hasDigitalMediaSource } from "./media-test-support";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SCHOOL_THINGS as pack } from "./school-things";
import { buildDigitalLearningTrack } from "./to-learning-track";
import { freezeStudioActivityHomeworkPayload } from "@/lib/class-homework/freeze-studio-activity";
import { spacePackToLessonScreens } from "@/lib/teacher-space/pack-to-screens";

describe("School Things digital pack", () => {
  it("extends the morning pack with the three source lessons and the final improvement", () => {
    expect(pack.lessons.map(l => l.title)).toEqual(["What’s in My School Bag?", "Can I Borrow It?", "Borrow, Swap, and Return"]);
    expect(pack.lessons.map(l => l.activities.length)).toEqual([4,4,4]);
    expect(Object.keys(pack.cards)).toEqual(["school-bag","rubber","pencil","ruler","notebook","book","pencil-case","pen"]);
    expect(pack.cards.rubber?.sentence).toContain("an eraser");
    expect(pack.lessons[2]!.activities[2]).toMatchObject({kind:"response",instruction:expect.stringMatching(/6–8 short lines.*give one object back/)});
    expect(pack.lessons[2]!.activities[3]).toMatchObject({kind:"response",fields:expect.arrayContaining([["revision","My improved line"]])});
  });
  it("includes all media, unambiguous selected answers and unique note keys", () => {
    const media=(src:string)=>expect(hasDigitalMediaSource(src),src).toBe(true);
    const fields:string[]=[];
    for(const c of Object.values(pack.cards)){media(c.audio);media(c.image);expect(c.alt).toBeTruthy();}
    for(const a of pack.lessons.flatMap(l=>l.activities)){
      switch (a.kind) {
        case "study":
          for (const id of a.cards) expect(pack.cards[id]).toBeTruthy();
          expect(new Set(a.cards).size).toBe(8);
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
            expect(s.order).toEqual(["notebook","pencil-case","book"]);
            for(const id of s.order) expect(pack.cards[id]).toBeTruthy();
            expect(s.transcript).toContain("Last, I put in my book");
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
  it.each([["complete",31,12],["name-it",13,4],["ask-politely",12,4],["borrow-return",6,4]] as const)(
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
      const frozen=freezeStudioActivityHomeworkPayload({activityId:"synthetic-school-pack",format:"learning_track",pack:track});
      expect(frozen.screenCount).toBe(count);
      const player=spacePackToLessonScreens(frozen.format,frozen.pack,frozen.activityId);
      expect(player.screens).toHaveLength(count);
      if(id==="complete"){
        const nativeText=JSON.stringify(frozen.pack);
        expect(nativeText).toContain("/eli-asks-for-an-eraser.mp3");
        expect(nativeText).toContain("Can I borrow");
        expect(nativeText).toContain("Why the new line is clearer");
      }
    }
  );
});
