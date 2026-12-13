import { hasDigitalMediaSource } from "./media-test-support";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MORNING_ROUTINES as pack } from "./morning-routines";
import { buildDigitalLearningTrack } from "./to-learning-track";
import { sameOrder } from "./types";
import { freezeStudioActivityHomeworkPayload } from "@/lib/class-homework/freeze-studio-activity";
import { spacePackToLessonScreens } from "@/lib/teacher-space/pack-to-screens";

describe("Ready for the Day digital pack", () => {
  it("follows all three print lessons and ends with a production and revision", () => {
    expect(pack.lessons.map(l => l.title)).toEqual(["Start the Morning","What Time Do You…?","My Ready-for-School Plan"]);
    expect(pack.lessons.map(l => l.activities.length)).toEqual([4,4,4]);
    expect(pack.lessons[0]!.activities[0]).toMatchObject({kind:"study",cards: expect.arrayContaining(["make-my-bed","get-dressed","leave-home"])});
    expect(pack.lessons[2]!.activities.map(a=>a.kind)).toEqual(["quiz","planner","response","response"]);
    expect(pack.lessons[2]!.activities[2]!.instruction).toContain("45–60 seconds");
    expect(pack.lessons[2]!.activities[3]!.instruction).toContain("rewrit");
  });
  it("only offers unique choices, complete answer keys, and bundled media", () => {
    const file = (src: string) => expect(hasDigitalMediaSource(src)).toBe(true);
    Object.values(pack.cards).forEach(c=>{file(c.image);file(c.audio);expect(c.alt).toBeTruthy();});
    for (const a of pack.lessons.flatMap(l=>l.activities)) {
      if (a.kind === "quiz") for (const q of a.items) {
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options.filter(o=>o===q.correct)).toHaveLength(1);
        if (q.audio) {file(q.audio);expect(q.transcript).toBeTruthy();}
      }
      if (a.kind === "sequence") for(const s of a.items) {
        file(s.audio);
        expect(new Set(s.order).size).toBe(s.order.length);
        for(const id of s.order) expect(pack.cards[id]).toBeTruthy();
        expect(sameOrder(s.order,s.order.slice(1))).toBe(false);
        expect(sameOrder(s.order,[...s.order].reverse())).toBe(false);
      }
      if (a.kind==="tiles") for(const t of a.items) {
        expect([...t.bank].sort()).toEqual([...t.order].sort());
        expect(t.order).not.toEqual(t.bank);
      }
    }
  });
  it("freezes the complete pack or individual lessons in the existing homework engine", () => {
    for(const [id,count,beats] of [["complete",32,12],["start",12,4],["times",14,4],["plan",6,4]] as const) {
      const track=buildDigitalLearningTrack(pack,id);
      expect(track.screens).toHaveLength(count);
      expect(track.beat_plan).toHaveLength(beats);
      let end=0;
      for(const b of track.beat_plan){expect(b.screenStart).toBe(end);end+=b.screenCount;expect(b.screenEnd).toBe(end);}
      expect(end).toBe(count);
      const frozen=freezeStudioActivityHomeworkPayload({activityId:"synthetic-track",format:"learning_track",pack:track});
      expect(frozen.screenCount).toBe(count);
      expect(spacePackToLessonScreens(frozen.format,frozen.pack,frozen.activityId).screens).toHaveLength(count);
    }
    expect(() => buildDigitalLearningTrack(pack, "not-a-lesson")).toThrow();
  });
});
