import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import market from "../content/digital-packs/market-v1.json";
import town from "../content/digital-packs/around-town-v1.json";
import animals from "../content/digital-packs/animals-v1.json";
import hobbies from "../content/digital-packs/hobbies-v1.json";
import clothes from "../content/digital-packs/clothes-for-the-weather-v1.json";
import pet from "../content/digital-packs/caring-for-a-pet-v1.json";
import subjects from "../content/digital-packs/school-subjects-v1.json";
import dayOut from "../content/digital-packs/plan-a-day-out-v1.json";
import materials from "../content/digital-packs/where-does-my-stuff-come-from-v1.json";
import past from "../content/digital-packs/what-was-the-past-like-v1.json";
import { COMMUNICATION_PACKS } from "../lib/digital-packs/communication-catalog";
import type { DigitalPack } from "../lib/digital-packs/types";

const batches = [
  { name:"A2 digital kits", catalog:[["subjects",subjects],["dayOut",dayOut],["materials",materials],["past",past]], offlineFile:process.env.A2_OFFLINE_FILE, screenshot:process.env.A2_SCREENSHOT },
  { name:"Speaking packs 1", catalog:[["market",market],["town",town],["animals",animals]], offlineFile:process.env.TRIO_OFFLINE_FILE, screenshot:process.env.TRIO_SCREENSHOT },
  { name:"Speaking packs 2", catalog:[["hobbies",hobbies],["clothes",clothes],["pet",pet]], offlineFile:process.env.TRIO2_OFFLINE_FILE, screenshot:process.env.TRIO2_SCREENSHOT },
] as const;

async function finishPack(page:Page, pack:DigitalPack){
  const lessonNav=page.getByRole("navigation",{name:"Lessons",exact:true});
  const activityNav=page.getByRole("navigation",{name:"Activities in this lesson",exact:true});
  const heard=new Set<string>();
  let didWrongQuiz=false;
  let didMap=false;
  await page.getByText("Jump to an activity",{exact:true}).filter({visible:true}).click();
  for(const [i, lesson] of pack.lessons.entries()){
    await lessonNav.getByRole("button",{name:new RegExp(`Lesson ${i+1} ·`)}).click();
    for(const [j, act] of lesson.activities.entries()){
      await activityNav.getByRole("button",{name:new RegExp(`^${j+1}\\. `)}).click();
      const panel=page.getByRole("region",{name:act.title,exact:true});
      await expect(panel).toBeVisible();
      if(act.kind==="study"){
        for(const [k,id] of act.cards.entries()){
          await panel.getByRole("button",{name:"Reveal the sentence"}).click();
          await expect(panel.getByText(pack.cards[id]!.sentence,{exact:true})).toBeVisible();
          await expect.poll(()=>panel.locator("img").evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
          if(k===0){
            await panel.locator("audio").evaluate(el=>(el as HTMLAudioElement).play());
            await expect.poll(()=>panel.locator("audio").evaluate(el=>(el as HTMLAudioElement).currentTime)).toBeGreaterThan(.1);
          }
          if(k+1<act.cards.length) await panel.getByRole("button",{name:"Next card",exact:true}).click();
        }
        await panel.getByRole("button",{name:"Finish the card deck"}).click();
      } else if(act.kind==="quiz"||act.kind==="sequence"||act.kind==="tiles"){
        for(const [k,item] of act.items.entries()){
          if("audio" in item && item.audio && !heard.has(item.audio)){
            heard.add(item.audio);
            const audio=panel.locator("audio");
            await audio.evaluate(el=>(el as HTMLAudioElement).play());
            await expect.poll(()=>audio.evaluate(el=>(el as HTMLAudioElement).currentTime)).toBeGreaterThan(.1);
            await audio.evaluate(el=>(el as HTMLAudioElement).pause());
            await panel.getByText("Show transcript",{exact:true}).click();
            await expect(panel.getByText(item.transcript!,{exact:true})).toBeVisible();
            await panel.getByText("Show transcript",{exact:true}).click();
          }
          if("correct" in item){
            if(item.image){
              await expect.poll(()=>panel.locator("img").evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
            }
            if(item.imageLayout==="map" && !didMap){
              didMap=true;
              await panel.getByText("Read the picture description",{exact:true}).click();
              await expect(panel.getByText(pack.cards[item.image!]!.alt,{exact:true})).toBeVisible();
            }
            if(!didWrongQuiz){
              didWrongQuiz=true;
              await panel.getByRole("button",{name:item.options.find(o=>o!==item.correct)!,exact:true}).click();
              await panel.getByRole("button",{name:"Check",exact:true}).click();
              await expect(panel.getByText("Not quite. Try another answer.",{exact:true})).toBeVisible();
            }
            await panel.getByRole("button",{name:item.correct,exact:true}).click();
          }else{
            for(const id of item.order)
              await panel.getByRole("button",{name:"audio" in item ? pack.cards[id]!.label : id,exact:true}).click();
          }
          await panel.getByRole("button",{name:"Check",exact:true}).click();
          await expect(panel.getByText(/^Correct\./)).toBeVisible();
          await panel.getByRole("button",{name:k+1<act.items.length?"Next item":"Finish activity",exact:true}).click();
        }
      } else {
        if(act.support){
          await panel.getByText(act.support.label,{exact:true}).click();
          await expect(panel.getByText(act.support.text,{exact:true})).toBeVisible();
        }
        for(const [k,[,label]] of act.fields.entries()){
          const answer=`Example ${pack.id} ${i+1}.${j+1}.${k+1}`;
          await panel.getByRole("textbox",{name:label,exact:true}).fill(answer);
        }
        await panel.getByRole("button",{name:"Mark activity complete"}).click();
      }
      await expect(panel.getByText("Activity complete. You can revisit it any time.",{exact:true})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    }
  }
  await expect(page.getByText("12 of 12 activities completed",{exact:true}).filter({visible:true})).toBeVisible();
  const [dl]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download my notes"}).click()]);
  expect(dl.suggestedFilename()).toBe(`my-${pack.id.replace(/-v\d+$/,"")}-notes.txt`);
  const notes=await readFile((await dl.path())!,"utf8");
  expect(notes).toContain(`Example ${pack.id} 3.3.1`);
  expect(notes).toContain(`Example ${pack.id} 3.4.1`);
  expect(heard.size).toBeGreaterThanOrEqual(2);
}

for(const batch of batches) test.describe(batch.name,()=>{
  const {catalog}=batch;
  for(const [key,data] of catalog){
    const entry=COMMUNICATION_PACKS[key];
    test(`${entry.name}: complete 12 activities from the teaching resource`,async({page})=>{
      await page.setViewportSize({width:320,height:880});
      await page.goto(entry.companionPath);
      await page.getByRole("link",{name:`Try the ${entry.name} digital pack (no account needed)`}).click();
      await page.waitForURL(`**${entry.practicePath}`);
      await expect.poll(() => page.title(), {timeout: 20_000}).toContain(entry.name);
      // During client navigation, Next can briefly retain the previous page's metadata.
      await expect.poll(() => page.locator('link[rel="canonical"]').evaluateAll(
        links => links.map(link => link.getAttribute("href"))
      )).toEqual(["https://weknowenglish.online" + entry.practicePath]);
      await finishPack(page,data as DigitalPack);
    });
  }

  test("teacher sign-in returns to the right builder for every pack in the batch",async({page})=>{
    for(const [key] of catalog){
      const entry=COMMUNICATION_PACKS[key];
      await page.goto(entry.practicePath);
      await page.getByRole("link",{name:"Already a teacher? Sign in"}).click();
      await page.waitForURL(u=>u.pathname==="/login"&&u.searchParams.get("portal")==="teacher");
      expect(new URL(page.url()).searchParams.get("next")).toBe(entry.teacherPath);
    }
  });

  test("offline batch keeps notes across topic switches and works without network",async({page})=>{
    const file=batch.offlineFile;
    test.skip(!file,"Set the offline file for this batch.");
    const requests:string[]=[];
    page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
    await page.context().setOffline(true);
    await page.setViewportSize({width:390,height:900});
    await page.goto(file!);
    const nav=page.getByRole("navigation",{name:"Choose a pack"});
    for(const [,data] of catalog){
      await nav.locator(`button[data-pack="${data.id}"]`).click();
      await expect(page.getByRole("heading",{name:data.title,exact:true})).toBeVisible();
      await finishPack(page,data as DigitalPack);
    }
    const first=catalog[0][1];
    await nav.locator(`button[data-pack="${first.id}"]`).click();
    await expect(page.getByText("12 of 12 activities completed",{exact:true}).filter({visible:true})).toBeVisible();
    await expect(page.locator("textarea").filter({visible:true}).first()).toHaveValue(`Example ${first.id} 3.4.1`);
    const ids=await page.locator("#app [id]").evaluateAll(els=>els.map(e=>e.id));
    expect(ids.length).toBe(new Set(ids).size);
    expect(requests).toEqual([]);
    if(batch.screenshot)await page.screenshot({path:batch.screenshot,fullPage:true});
  });
});
