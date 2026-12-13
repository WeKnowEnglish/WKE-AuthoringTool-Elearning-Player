import { hasDigitalMediaSource } from "./media-test-support";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COMMUNICATION_PACKS } from "./communication-catalog";
import type { DigitalPack } from "./types";
import { buildDigitalLearningTrack } from "./to-learning-track";
import { freezeStudioActivityHomeworkPayload } from "@/lib/class-homework/freeze-studio-activity";
import { spacePackToLessonScreens } from "@/lib/teacher-space/pack-to-screens";
import { getStaticPublicSitemapSources } from "@/lib/seo/sitemap-registry";

const entries=Object.values(COMMUNICATION_PACKS);
const native = (a: DigitalPack["lessons"][number]["activities"][number]): number => {
  if(a.kind==="quiz" || a.kind==="tiles") return a.items.length;
  if(a.kind==="sequence") return a.items.reduce((n,s)=>n+s.order.length,0);
  return 1;
};
for (const entry of entries) {
  const pack = JSON.parse(readFileSync(join(process.cwd(),"content","digital-packs",entry.packId+".json"),"utf8")) as DigitalPack;
  describe(entry.name,()=>{
    it("has three completed lessons, media and clear answer keys",()=>{
      expect(pack.id).toBe(entry.packId);
      expect(pack.cefr).toBe(entry.cefr);
      expect(pack.lessons.map(l=>l.activities.length)).toEqual([4,4,4]);
      const fieldIds:string[]=[];
      const audio=new Set<string>();
      const media=(src:string, ext:string)=>{
        expect(src).toMatch(new RegExp(`^/wke-preview/${pack.id}/[a-z0-9-]+\\.${ext}$`));
        expect(hasDigitalMediaSource(src),src).toBe(true);
      };
      for(const c of Object.values(pack.cards)){
        media(c.image,"webp");media(c.audio,"mp3");expect(c.alt).toBeTruthy();
      }
      const activityIds:string[]=[];
      for (const lesson of pack.lessons) for (const a of lesson.activities){
        activityIds.push(a.id);
        expect(a.instruction).toBeTruthy();
        if(a.kind==="study") for(const id of a.cards) expect(pack.cards[id]).toBeTruthy();
        if(a.kind==="quiz") for(const q of a.items){
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.options.filter(o=>o===q.correct)).toHaveLength(1);
          if(q.image) expect(pack.cards[q.image]).toBeTruthy();
          if(q.imageLayout==="map") expect(pack.cards[q.image!]?.alt.length).toBeGreaterThan(30);
          if(q.audio){media(q.audio,"mp3");expect(q.transcript).toBeTruthy();audio.add(q.audio);}
        }
        if(a.kind==="sequence") for(const s of a.items){
          media(s.audio,"mp3");expect(s.transcript).toBeTruthy();audio.add(s.audio);
          expect(s.order.length).toBeGreaterThanOrEqual(3);
          expect(new Set(s.order).size).toBe(s.order.length);
          for(const id of s.order)expect(pack.cards[id]).toBeTruthy();
        }
        if(a.kind==="tiles") for(const t of a.items){
          expect(new Set(t.bank).size).toBe(t.bank.length);
          expect([...t.bank].sort()).toEqual([...t.order].sort());
          expect(t.order).not.toEqual(t.bank);
        }
        if(a.kind==="response"||a.kind==="planner") fieldIds.push(...a.fields.map(([key])=>key));
      }
      expect(new Set(activityIds).size).toBe(activityIds.length);
      expect(new Set(fieldIds).size).toBe(fieldIds.length);
      expect(audio.size).toBeGreaterThanOrEqual(2);
      const last=pack.lessons[2]?.activities[3];
      expect(last?.kind).toBe("response");
      expect(`${last?.title} ${last?.instruction}`).toMatch(/improv|revis|rewrit|say .*again|change .*try again|clearer/i);
    });
    it("freezes each individually assignable lesson and the complete pack",()=>{
      for(const id of ["complete",...pack.lessons.map(l=>l.id)]){
        const lessons=id==="complete"?pack.lessons:pack.lessons.filter(l=>l.id===id);
        const expected=lessons.flatMap(l=>l.activities).reduce((n,a)=>n+native(a),0);
        const track=buildDigitalLearningTrack(pack,id);
        expect(track.screens).toHaveLength(expected);
        expect(track.beat_plan).toHaveLength(4*lessons.length);
        let cursor=0;
        for(const b of track.beat_plan){
          expect(b.screenStart).toBe(cursor);cursor+=b.screenCount;
          expect(b.screenEnd).toBe(cursor);
        }
        expect(cursor).toBe(expected);
        const frozen=freezeStudioActivityHomeworkPayload({activityId:"synthetic-pack",format:"learning_track",pack:track});
        expect(frozen.screenCount).toBe(expected);
        expect(spacePackToLessonScreens(frozen.format,frozen.pack,frozen.activityId).screens).toHaveLength(expected);
      }
    });
  });
}
it("indexes every public practice URL once, not their teacher counterparts",()=>{
  const sitemap=getStaticPublicSitemapSources().map(entry=>entry.path);
  for(const p of entries){
    expect(sitemap.filter(path=>path===p.practicePath)).toHaveLength(1);
    expect(sitemap).not.toContain(p.teacherPath);
  }
});
