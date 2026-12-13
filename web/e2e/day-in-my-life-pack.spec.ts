import { test, expect, type Page } from "@playwright/test";
import rawPack from "../content/digital-packs/day-in-my-life-v1.json";
import type { DigitalPack } from "../lib/digital-packs/types";
import { readFile } from "node:fs/promises";
const pack = rawPack as DigitalPack;
const route="/resources/daily-routines/a-day-in-my-life";
const teacher="/teacher/activity-builder/a-day-in-my-life";

async function playAudio(page: Page, audio: ReturnType<Page["locator"]>) {
  await audio.evaluate(el => (el as HTMLAudioElement).play());
  await expect.poll(()=>audio.evaluate(el=>(el as HTMLAudioElement).currentTime)).toBeGreaterThan(.1);
  await audio.evaluate(el => (el as HTMLAudioElement).pause());
}

async function completePack(page: Page) {
  const activityNav=page.getByRole("navigation",{name:"Activities in this lesson"});
  await page.getByText("Jump to an activity",{exact:true}).click();
  for(const [i,lesson] of pack.lessons.entries()){
    await page.getByRole("navigation",{name:"Lessons"}).getByRole("button",{name:new RegExp(`Lesson ${i+1} ·`)}).click();
    for(const [j,act] of lesson.activities.entries()){
      await activityNav.getByRole("button",{name:new RegExp(`^${j+1}\\. `)}).click();
      const panel=page.getByRole("region",{name:act.title,exact:true});
      await expect(panel).toBeVisible();
      if(act.kind==="study"){
        for(const [k,id] of act.cards.entries()){
          await panel.getByRole("button",{name:"Reveal the sentence"}).click();
          await expect(panel.getByText(pack.cards[id]!.sentence,{exact:true})).toBeVisible();
          await expect.poll(()=>panel.locator("img").evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
          if(k===0) await playAudio(page,panel.locator("audio"));
          if(k+1<act.cards.length) await panel.getByRole("button",{name:"Next card",exact:true}).click();
        }
        await panel.getByRole("button",{name:"Finish the card deck"}).click();
      } else if(act.kind==="quiz" || act.kind==="tiles" || act.kind==="sequence"){
        for(const [k,item] of act.items.entries()){
          if("audio" in item && item.audio && ("order" in item || k===4)){
            await playAudio(page,panel.locator("audio"));
            await panel.getByText("Show transcript",{exact:true}).click();
            await expect(panel.getByText(item.transcript!,{exact:true})).toBeVisible();
            await panel.getByText("Show transcript",{exact:true}).click();
          }
          if("correct" in item){
            if(act.id==="choose-phrases" && k===0){
              await panel.getByRole("button",{name:item.options.find(s=>s!==item.correct)!,exact:true}).click();
              await panel.getByRole("button",{name:"Check",exact:true}).click();
              await expect(panel.getByText("Not quite. Try another answer.",{exact:true})).toBeVisible();
            }
            await panel.getByRole("button",{name:item.correct,exact:true}).click();
          } else {
            if("audio" in item){
              for(const id of [...item.order].reverse()) await panel.getByRole("button",{name:pack.cards[id]!.label,exact:true}).click();
              await panel.getByRole("button",{name:"Check",exact:true}).click();
              await expect(panel.getByText("Not quite. Listen for the order, then undo and try again.",{exact:true})).toBeVisible();
              for(const _ of item.order) await panel.getByRole("button",{name:"Undo last",exact:true}).click();
            }
            for(const id of item.order) await panel.getByRole("button",{name:"audio" in item?pack.cards[id]!.label:id,exact:true}).click();
          }
          await panel.getByRole("button",{name:"Check",exact:true}).click();
          await expect(panel.getByText(/^Correct\./)).toBeVisible();
          await panel.getByRole("button",{name:k+1<act.items.length?"Next item":"Finish activity",exact:true}).click();
        }
      }else {
        if(act.support){
          await panel.getByText(act.support.label,{exact:true}).click();
          await expect(panel.getByText(act.support.text,{exact:true})).toBeVisible();
        }
        for(const [id,label] of act.fields){
          await panel.getByRole("textbox",{name:label,exact:true}).fill(id==="first-version" ? "After school, I go home." : id==="revision" ? "After school, I usually go home, but at weekends I play with friends." : "A made-up practice answer.");
        }
        await panel.getByRole("button",{name:"Mark activity complete"}).click();
      }
      await expect(panel.getByText("Activity complete. You can revisit it any time.",{exact:true})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    }
  }
  await expect(page.getByText("12 of 12 activities completed",{exact:true})).toBeVisible();
  const [dl]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download my notes"}).click()]);
  expect(dl.suggestedFilename()).toBe("my-day-in-my-life-notes.txt");
  const notes=await readFile((await dl.path())!,"utf8");
  expect(notes).toContain("After school, I go home.");
  expect(notes).toContain("After school, I usually go home, but at weekends I play with friends.");
  expect(notes).not.toContain("My morning timeline");
}
test("a phone-sized browser can follow both linked packs and complete the whole-day pack",async({page})=>{
  await page.setViewportSize({width:320,height:890});
  await page.goto("/resources/daily-routines");
  await page.getByRole("link",{name:"Open the complete Morning Routines pack"}).click();
  await page.getByRole("link",{name:"Next pack: A Day in My Life"}).click();
  await page.waitForURL(`**${route}`);
  await expect(page).toHaveTitle(/A Day in My Life/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${route}$`));
  await completePack(page);
});
test("teacher sign-in points back to the pack builder",async({page})=>{
  await page.goto(route);
  await page.getByRole("link",{name:"Open teacher assignment options"}).click();
  await page.waitForURL(u=>u.pathname==="/login"&&u.searchParams.get("portal")==="teacher");
  expect(new URL(page.url()).searchParams.get("next")).toBe(teacher);
});
test("the downloadable pack works offline without any network",async({page})=>{
  const file=process.env.DAY_OFFLINE_FILE;
  test.skip(!file,"Set DAY_OFFLINE_FILE to test the standalone pack.");
  const urls:string[]=[];
  page.on("request",r=>{if(/^https?:/.test(r.url()))urls.push(r.url());});
  await page.context().setOffline(true);
  await page.setViewportSize({width:390,height:900});
  await page.goto(file!);
  await expect(page.getByRole("heading",{name:"A Day in My Life",exact:true})).toBeVisible();
  if(process.env.DAY_SCREENSHOT) {
    await expect.poll(()=>page.locator("img").first().evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await page.screenshot({path:process.env.DAY_SCREENSHOT,fullPage:true});
  }
  await completePack(page);
  expect(urls).toEqual([]);
});
