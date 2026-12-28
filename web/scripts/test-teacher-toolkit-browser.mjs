import {chromium,webkit} from "playwright";
import assert from "node:assert/strict";
import path from "node:path";
import {existsSync} from "node:fs";
const out=path.resolve(import.meta.dirname,"../../output/teacher-toolkit-qa");
const edge="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const browser=await chromium.launch(existsSync(edge)?{executablePath:edge}:{});
let cases=0;
async function suite(engine, browser) {
 for(const width of [320,390,768,1100,1440]) {
  const page=await browser.newPage({viewport:{width,height:width<600?844:900}});
  console.log(engine,width);page.setDefaultTimeout(12000);const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const external=[];page.on("request",r=>{if(!r.url().startsWith("http://127.0.0.1:4321"))external.push(r.url())});
  await page.goto("http://127.0.0.1:4321/teacher?role="+(width===1440?"plus":"beta"));
  await page.getByRole("link",{name:"Tools",exact:true}).click();
  await page.getByRole("heading",{name:"Teacher toolkit",exact:true}).waitFor();
  assert.equal(await page.getByRole("link",{name:"Tools",exact:true}).getAttribute("aria-current"),"page");
  const nav=page.getByRole("navigation",{name:"Teacher workspace"});
  const navRects=await nav.locator("a").filter({visible:true}).evaluateAll(els=>els.map(a=>({x:a.getBoundingClientRect().x,r:a.getBoundingClientRect().right,t:a.getBoundingClientRect().top,b:a.getBoundingClientRect().bottom,name:a.textContent})));
  assert(navRects.every(r=>r.x>=-1&&r.r<=width+1),JSON.stringify(navRects));
  if(width===390||width===1440)await page.screenshot({path:path.join(out,engine+"-timer-"+width+".png"),fullPage:true});
  await page.getByRole("button",{name:"30s",exact:true}).click();
  await page.getByRole("button",{name:"Start",exact:true}).click();
  await page.waitForTimeout(500); await page.getByRole("button",{name:"Pause",exact:true}).click();
  assert.match(await page.getByRole("timer",{name:"Time"}).innerText(),/^0:(29|30)$/);
  await page.getByRole("button",{name:"+15s",exact:true}).click();
  assert.match(await page.getByRole("timer",{name:"Time"}).innerText(),/^0:(44|45)$/);
  await page.getByRole("button",{name:"Present",exact:true}).click();await page.getByRole("button",{name:"Exit presentation"}).waitFor();await page.keyboard.press("Escape");await page.getByRole("button",{name:"Present",exact:true}).waitFor();
  await page.getByRole("button",{name:"Student picker",exact:true}).click();
  await page.getByLabel("Temporary name list").fill("ALPHA\nALPHA\nBETA\nGAMMA");
  await page.getByRole("button",{name:"Use names"}).click();
  await page.getByRole("button",{name:"Pick two",exact:true}).click();
  await page.getByRole("button",{name:"Pick",exact:true}).click();
  const selected=page.getByRole("status").filter({hasText:"Selected"});
  const first=await selected.innerText();await page.getByRole("button",{name:"Pick",exact:true}).click();const second=await selected.innerText();assert.notEqual(first,second);
  await page.getByRole("button",{name:"Group maker",exact:true}).click();await page.getByRole("button",{name:"Generate",exact:true}).click();
  assert.equal(await page.locator('input[value^="Group "]').count(),2);
  await page.getByRole("button",{name:"Dice",exact:true}).click();
  await page.getByRole("button",{name:"Labels",exact:true}).click();await page.getByLabel("Labels (comma-separated)").fill("cat,dog");await page.getByRole("button",{name:"Roll",exact:true}).click();
  const result=page.getByRole("status").filter({hasText:"Result"});assert.match(await result.innerText(),/(cat|dog)/);
  await page.getByRole("button",{name:"Lock",exact:true}).click();assert(await page.getByRole("button",{name:"Roll",exact:true}).isDisabled());await page.getByRole("button",{name:"Unlock",exact:true}).click();
  await page.getByRole("button",{name:"Pin",exact:true}).click();
  await page.getByRole("link",{name:"Teach",exact:true}).click();
  const float=page.getByRole("complementary",{name:"Pinned local teacher toolkit"});
  await float.waitFor();assert.match(await float.getByRole("status").innerText(),/(cat|dog)/);
  await float.getByRole("button",{name:"Minimize toolkit"}).click();await page.getByRole("button",{name:"Expand teacher toolkit"}).click();await float.waitFor();
  await float.getByRole("button",{name:"Dismiss toolkit"}).click();assert.equal(await float.count(),0);
  await page.getByRole("link",{name:"Tools",exact:true}).click();
  await page.getByRole("button",{name:"Scratch board",exact:true}).click();
  const canvas=page.locator("canvas");await canvas.scrollIntoViewIfNeeded();const rect=await canvas.boundingBox();assert(rect);await page.mouse.move(rect.x+20,rect.y+20);await page.mouse.down();await page.mouse.move(rect.x+80,rect.y+80);await page.mouse.up();
  const drawn=await canvas.evaluate(c=>c.toDataURL());
  await page.getByRole("button",{name:"Clear",exact:true}).click();assert.notEqual(drawn,await canvas.evaluate(c=>c.toDataURL()));
  await page.getByRole("button",{name:"Student picker",exact:true}).click();assert.equal(await page.getByLabel("Temporary name list").inputValue(),"ALPHA\nALPHA\nBETA\nGAMMA");
  assert.equal(await page.evaluate(()=>JSON.stringify(sessionStorage).includes("ALPHA")||JSON.stringify(localStorage).includes("ALPHA")),false);
  await page.evaluate(()=>window.switchSyntheticOwner());
  await page.getByRole("button",{name:"Student picker",exact:true}).click();assert.equal(await page.getByLabel("Temporary name list").inputValue(),"");
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  await page.screenshot({path:path.join(out,engine+"-"+width+".png"),fullPage:true});
  if(width===390){await page.getByRole("button",{name:"Settings",exact:true}).focus();await page.keyboard.press("Enter");await page.getByRole("group",{name:"Contrast mode"}).getByRole("button",{name:"Dark",exact:true}).click();await page.keyboard.press("Escape");assert.equal(await page.locator("[data-teacher-root]").getAttribute("data-teacher-theme-mode"),"dark");await page.screenshot({path:path.join(out,engine+"-dark-"+width+".png"),fullPage:true});}
  await page.close();cases++;
 }
 const live=await browser.newPage({viewport:{width:390,height:844}});
 await live.goto("http://127.0.0.1:4321/teacher/virtual-classroom/fixture?role=plus");
 assert.equal(await live.getByRole("link",{name:"Tools",exact:true}).count(),0);
 await live.getByRole("button",{name:"30s",exact:true}).click();
 await live.getByRole("button",{name:"Start",exact:true}).click();
 await live.getByRole("button",{name:"Hide from students",exact:true}).click();
 await live.getByRole("button",{name:"Roll",exact:true}).click();
 await live.getByRole("button",{name:"Pick",exact:true}).click();
 const commands=await live.evaluate(()=>window.liveCommands);
 assert.deepEqual(commands,[{type:"START_TIMER",durationMs:30000},{type:"SET_TIMER_VISIBLE",visibleToStudents:false},{type:"ROLL_DICE"},{type:"PICK"}]);
 assert.equal(await live.getByLabel("Temporary name list").count(),0);
 await live.close(); cases++;
}
try{await suite("chromium",browser);}finally{await browser.close();}
try{const wk=await webkit.launch();try{await suite("webkit",wk);}finally{await wk.close()}}catch(e){if(!String(e.message).includes("Executable doesn't exist"))throw e;console.log("WebKit not installed");}
console.log("Browser cases passed:",cases);
