import { test, expect, type Page } from "@playwright/test";
import rawPack from "../content/digital-packs/morning-routines-v1.json";
import type { DigitalPack } from "../lib/digital-packs/types";
const pack = rawPack as DigitalPack;
import { readFile } from "node:fs/promises";

const packUrl = "/resources/daily-routines/morning-routines";
const teacherUrl = "/teacher/activity-builder/morning-routines";
export async function finishMorningPack(page: Page) {
  const nav = page.getByRole("navigation",{name:"Lessons"});
  await page.getByText("Jump to an activity",{exact:true}).click();
  const items = page.getByRole("navigation",{name:"Activities in this lesson"});
  for (const [i, lesson] of pack.lessons.entries()) {
    await nav.getByRole("button",{name:new RegExp(`Lesson ${i+1} ·`)}).click();
    for (const [j, activity] of lesson.activities.entries()) {
      await items.getByRole("button",{name:new RegExp(`^${j+1}\\. `)}).click();
      const area = page.getByRole("region",{name:activity.title,exact:true});
      if (activity.kind==="study") {
        for (const [k,id] of activity.cards.entries()) {
          await area.getByRole("button",{name:"Reveal the sentence"}).click();
          await expect(area.getByText(pack.cards[id]!.sentence,{exact:true})).toBeVisible();
          if (k===0) {
            const sound=area.locator("audio");
            await sound.evaluate(el=>(el as HTMLAudioElement).play());
            await expect.poll(()=>sound.evaluate(el=>(el as HTMLAudioElement).currentTime)).toBeGreaterThan(.1);
          }
          if(k+1<activity.cards.length) await area.getByRole("button",{name:"Next card"}).click();
        }
        await area.getByRole("button",{name:"Finish the card deck"}).click();
      } else if (activity.kind==="quiz" || activity.kind==="tiles" || activity.kind==="sequence") {
        for (const [k,item] of activity.items.entries()) {
          if ("correct" in item) {
            if (activity.id==="picture-check" && k===0) {
              await area.getByRole("button",{name:item.options[0],exact:true}).click();
              await area.getByRole("button",{name:"Check",exact:true}).click();
              await expect(area.getByText("Not quite. Try another answer.",{exact:true})).toBeVisible();
            }
            await area.getByRole("button",{name:item.correct,exact:true}).click();
          } else {
            for(const value of item.order) {
              const label="audio" in item ? pack.cards[value]!.label : value;
              await area.getByRole("button",{name:label,exact:true}).click();
            }
          }
          await area.getByRole("button",{name:"Check",exact:true}).click();
          await expect(area.getByText(/^Correct\./)).toBeVisible();
          await area.getByRole("button",{name:k+1<activity.items.length ? "Next item" : "Finish activity",exact:true}).click();
        }
      } else {
        if(activity.kind==="planner") {
          for(const [k,id] of activity.cards.slice(0,7).entries()) {
            await area.getByRole("combobox",{name:`Step ${k+1}`,exact:true}).selectOption(id);
            if (k<3) await area.getByLabel(`Time for step ${k+1}`,{exact:true}).fill(`0${k+6}:15`);
          }
          await expect(area.getByText("7 actions · 3 times",{exact:true})).toBeVisible();
        }
        for(const [id,label] of activity.fields) await area.getByRole("textbox",{name:label,exact:true})
          .fill(id==="first-version" ? "First, I wake up at seven." : id==="revised" ? "First, I wake up at half past six." : "A practice answer.");
        await area.getByRole("button",{name:"Mark activity complete"}).click();
      }
      await expect(area.getByText("Activity complete. You can revisit it any time.",{exact:true})).toBeVisible();
    }
  }
  await expect(page.getByText("12 of 12 activities completed",{exact:true})).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Download my notes"}).click()]);
  const notes=await readFile((await download.path())!,"utf8");
  expect(notes).toContain("First, I wake up at seven.");
  expect(notes).toContain("First, I wake up at half past six.");
  expect(notes).toContain("3. I make my bed. Time: 08:15");
}

test("signed-out phone can finish all twelve Morning Routines activities", async ({page})=>{
  await page.setViewportSize({width:320,height:850});
  await page.goto("/resources/daily-routines");
  await page.getByRole("link",{name:"Open the complete Morning Routines pack"}).click();
  await page.waitForURL(`**${packUrl}`);
  await finishMorningPack(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("teacher assignment options preserve the normal sign-in return",async({page})=>{
  await page.goto(packUrl);
  await page.getByRole("link",{name:"Open teacher assignment options"}).click();
  await page.waitForURL(u=>u.pathname==="/login"&&u.searchParams.get("portal")==="teacher");
  expect(new URL(page.url()).searchParams.get("next")).toBe(teacherUrl);
});

test("offline copy completes all twelve with no network",async({page})=>{
  const file=process.env.MORNING_OFFLINE_FILE;
  test.skip(!file,"Set MORNING_OFFLINE_FILE to run the portable-file check.");
  const urls:string[]=[];
  page.on("request",r=>{if(/^https?:/.test(r.url())) urls.push(r.url());});
  await page.context().setOffline(true);
  await page.setViewportSize({width:390,height:950});
  await page.goto(file!);
  await page.getByRole("heading",{name:"Ready for the Day!"}).waitFor();
  await page.waitForFunction(()=>[...document.querySelectorAll("img")].every(img=>img.complete&&img.naturalWidth>0));
  if(process.env.MORNING_SCREENSHOT) await page.screenshot({path:process.env.MORNING_SCREENSHOT,fullPage:true});
  await finishMorningPack(page);
  expect(urls).toEqual([]);
});
