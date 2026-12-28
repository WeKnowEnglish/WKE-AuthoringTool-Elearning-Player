// Run against scripts/preview-create-workflow.mjs on localhost:4506 only.
import {chromium,webkit} from "playwright";
import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs/promises";
const base="http://127.0.0.1:4506",out=path.resolve(import.meta.dirname,"../../output/create-workflow-qa");
await fs.mkdir(out,{recursive:true});
async function check(page,selector){
 const result=await page.locator(selector).evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,root:window.scrollY}));
 assert.ok(result.scroll<=result.width+2,JSON.stringify(result));assert.equal(result.root,0);
}
for(const [name,engine] of [["chromium",chromium],["webkit",webkit]]){
 const browser=await engine.launch();
 try{
  for(const [width,height,role] of [[1440,900,"plus"],[1024,768,"admin"],[390,740,"beta"],[320,568,"beta"]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600,deviceScaleFactor:1});
   await page.route("**/*",route=>route.request().url().startsWith(base+"/")?route.continue():route.abort());
   await page.addInitScript(()=>localStorage.setItem("wke.teacher.theme.v1",JSON.stringify({mode:"light",tint:"blue"})));
   await page.goto(base+"/teacher/beta/create?role="+role);await page.locator("[data-create-workflow]").waitFor();
   await check(page,"[data-create-workflow]");
   assert.equal(await page.getByRole("link",{name:"Create an interactive picture"}).count(),role==="beta"?0:1);
   assert.equal(await page.getByRole("link",{name:"Advanced activity catalog"}).count(),role==="beta"?0:1);
   if(width===1440||width===390)await page.screenshot({path:path.join(out,name+"-create-"+width+".png")});
   await page.getByRole("link",{name:"Create vocabulary practice"}).click();await page.locator("[data-vocabulary-workflow]").waitFor({timeout:20000});
   await page.getByRole("button",{name:"Use the food-word example",exact:true}).click();await page.getByRole("button",{name:"Build",exact:true}).click();
   await check(page,"[data-vocabulary-workflow]");
   assert.equal(await page.getByRole("checkbox",{name:"Study cards",exact:true}).isChecked(),true);
   await page.getByRole("checkbox",{name:"Spelling practice",exact:true}).check();
   await page.getByRole("button",{name:"Build practice",exact:true}).scrollIntoViewIfNeeded();
   assert.equal(await page.getByRole("button",{name:"Build practice",exact:true}).isEnabled(),true);
      if(width===1440||width===390)await page.screenshot({path:path.join(out,name+"-vocabulary-"+width+".png")});
   if(width===390){
    for(const mode of ["medium","sepia","dark","light"]){
     await page.evaluate(mode=>{localStorage.setItem("wke.teacher.theme.v1",JSON.stringify({mode,tint:"blue"}));window.dispatchEvent(new StorageEvent("storage",{key:"wke.teacher.theme.v1"}));},mode);
     await page.waitForFunction(mode=>document.querySelector("[data-teacher-root]")?.getAttribute("data-teacher-theme-mode")===mode,mode);
     await check(page,"[data-vocabulary-workflow]");
     const color=await page.locator("[data-vocabulary-workflow]").evaluate(el=>({text:getComputedStyle(el).color,root:getComputedStyle(document.querySelector("[data-teacher-root]")).color}));
     assert.equal(color.text,color.root);
    }
   }
   await page.getByRole("button",{name:"Prepare",exact:true}).click();
   assert.ok(await page.getByLabel("Activity name",{exact:true}).inputValue());
   await page.getByRole("link",{name:"Create activity",exact:true}).click();await page.locator("[data-create-workflow]").waitFor();
   await page.getByRole("link",{name:"Shared document",exact:true}).click();await page.getByRole("heading",{name:"Prepare for class"}).waitFor();
   assert.equal(await page.getByLabel("Title",{exact:true}).inputValue(),"Shared document");
   await page.waitForFunction(()=>window.__fixtureResourceCalls?.length===1);assert.deepEqual(await page.evaluate(()=>window.__fixtureResourceCalls?.map(x=>x.action)),["list"]);
   await page.getByRole("button",{name:"Cancel",exact:true}).click();assert.equal(await page.getByLabel("Title",{exact:true}).count(),0);
   await page.getByRole("link",{name:"Back to Create activity"}).click();await page.locator("[data-create-workflow]").waitFor();
   await page.getByRole("link",{name:"Presentation",exact:true}).click();await page.getByRole("heading",{name:"Prepare for class"}).waitFor();
   assert.equal(await page.getByLabel("Title",{exact:true}).inputValue(),"Presentation");await page.waitForFunction(()=>window.__fixtureResourceCalls?.length===1);assert.deepEqual(await page.evaluate(()=>window.__fixtureResourceCalls?.map(x=>x.action)),["list"]);
   console.log(name,width,height,role,"passed");
   await page.close();
  }
 }finally{await browser.close();}
}
