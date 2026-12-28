// Repeatable headless check of the local synthetic teacher workspace only. Start preview-teacher-workspace.mjs first; no hosted requests.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.WKE_BROWSER_EXECUTABLE?{executablePath:process.env.WKE_BROWSER_EXECUTABLE}:{}),args:['--disable-gpu']});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base='http://127.0.0.1:'+(process.env.PORT||4319)+'/teacher/classes/synthetic-class';
const button=(name)=>page.getByRole('button',{name,exact:true});
const link=(name)=>page.getByRole('link',{name,exact:true});
const waitText=async(text)=>page.getByText(text,{exact:true}).first().waitFor({timeout:10000});
const calls=()=>page.evaluate(()=>window.__fixtureCalls);
async function open(query, width=1440){
  await page.setViewportSize({width,height:width<700?850:900});
  await page.goto(base+'?'+query);
  await page.getByRole('heading',{name:'English Explorers',exact:true}).waitFor({timeout:12000});
}
async function assertOverflow(){
  const dims=await page.evaluate(()=>({w:window.innerWidth,s:document.documentElement.scrollWidth}));
  assert.ok(dims.s<=dims.w+1,JSON.stringify(dims));
}
async function opts(){
  const summary=page.locator('summary[aria-label="Class options"]');
  await summary.click(); await waitText('Student classroom settings');
  const bounds=await page.locator('summary[aria-label="Class options"] + div').boundingBox();
  assert.ok(bounds.x>=0 && bounds.x+bounds.width<=page.viewportSize().width+1,JSON.stringify(bounds));
  await summary.click();
}
try{
  for(const role of ['beta','light','plus','admin']){
    for(const state of ['normal','trial','archived']){
      await open('role='+role+(state==='trial'?'&trial=1':state==='archived'?'&archived=1':''));
      const canHost=role==='plus'||role==='admin';
      await waitText(role==='beta'?'Activities':'Lessons'); await waitText('Roster'); await waitText('Homework');
      assert.equal(await link('Schedule').count(),role==='beta'?0:1);
      assert.equal(await link('Class updates').count(),role==='beta'?0:1);
      if(state==='archived'){
        await waitText('Archived class');
        assert.equal(await button('Start or resume class').count(),0);
        assert.equal(await button('Start unscheduled class').count(),0);
        assert.equal((await calls()).filter(x=>x.path.endsWith('/live-state')).length,0);
      }else if(canHost){await button('Start unscheduled class').waitFor();assert.equal(await button('Start or resume class').count(),0);}
      else if(role==='beta'){await button('Start or resume class').waitFor();assert.equal((await calls()).filter(x=>x.path.endsWith('/live-state')).length,0);}
      else {assert.equal(await page.getByText('Ready to teach?',{exact:true}).count(),0);}
      if(state==='trial')await waitText('Student discovery');
      await opts(); await assertOverflow();
    }
  }
  console.log('Role × normal/trial/archived matrix passed');
  for(const width of [1440,1024,390,320]){
    await open('role=plus',width);await button('Start unscheduled class').waitFor();await assertOverflow();await opts();
    await page.screenshot({path:'../output/teacher-workspace-qa/class-hub-plus-'+width+'.png',fullPage:true});
    await open('role=beta',width);await assertOverflow();await opts();await page.screenshot({path:'../output/teacher-workspace-qa/class-hub-beta-'+width+'.png',fullPage:true});
  }
  console.log('Desktop/tablet/phone viewport and options bounds passed');
  await open('role=plus&state=early');await button('Start class for students').waitFor();await button('Prepare room').waitFor();
  await open('role=plus&state=too-early');await button('Start unscheduled class').waitFor();assert.equal(await button('Prepare room').count(),0);
  await open('role=plus&state=prep');await button('Resume preparation').waitFor();await button('Start class for students').waitFor();await waitText('Teacher preparation only. Students cannot join yet.');
  await open('role=plus&state=waiting');await button('Resume class').waitFor();await waitText('Waiting room open');
  for(const state of ['live','temporary','beta-mapped']){await open('role=plus&state='+state);await button('Resume class').waitFor();assert.equal(await button('Start unscheduled class').count(),0);assert.equal(await button('Start class for students').count(),0);}
  await open('role=plus&state=error');await button('Retry status').waitFor();assert.equal(await button('Start unscheduled class').count(),0);await waitText('Synthetic status check failed No new room has been started.');
  console.log('Server-state launch matrix passed');
  await open('role=plus&state=none');await button('Start unscheduled class').click();
  assert.equal((await calls()).filter(x=>x.path.endsWith('/host')).length,0);
  const confirm=page.getByRole('alertdialog').getByRole('button',{name:'Start unscheduled class',exact:true});
  await confirm.click();
  await page.waitForFunction(()=>window.__fixtureCalls.some(x=>x.path.endsWith('/host')));
  const host=(await calls()).filter(x=>x.path.endsWith('/host'));assert.equal(host.length,1);assert.equal(host[0].body.mode,'extra');
  for(const p of context.pages())if(p!==page)await p.close();
  await open('role=plus&state=race');await button('Start unscheduled class').click();await page.getByRole('alertdialog').getByRole('button',{name:'Start unscheduled class',exact:true}).click();
  await page.waitForFunction(()=>window.__fixtureCalls.some(x=>x.path.endsWith('/restore')));
  assert.equal((await calls()).filter(x=>x.path.endsWith('/host')).length,0);
  for(const p of context.pages())if(p!==page)await p.close();
  await open('role=beta');await button('Start or resume class').click();
  await page.waitForFunction(()=>window.__fixtureCalls.some(x=>x.path==='/api/beta-live'));
  const beta=(await calls()).filter(x=>x.path==='/api/beta-live');
  assert.equal(beta.length,1);assert.equal(beta[0].body.classId,'synthetic-class');assert.equal(beta[0].body.action,'create');
  for(const p of context.pages())if(p!==page)await p.close();
  console.log('Explicit extra confirmation, duplicate-room preflight and Beta class start/resume passed');
  await open('role=plus');await link('Homework').click();await waitText('Practice at the market');
  await page.getByRole('button',{name:/^Practice at the market/}).click();
  const title=page.getByRole('textbox',{name:'Title',exact:true});
  await title.fill('Unfinished homework');await button('Roster').click();await waitText('Alex');
  await button('Homework').click();assert.equal(await title.inputValue(),'Unfinished homework');
  await link('Back').click();await waitText('Alex');
  await link('Back').click();assert.equal(await title.inputValue(),'Unfinished homework');
  await link('Back').click();await link('Roster').click();await button('Homework').click();assert.equal(await title.inputValue(),'Unfinished homework');
  await page.goBack();await waitText('Alex');
  console.log('Homework draft survives roster switch, hub return, and browser back');
  await open('role=plus&tab=lesson&lessonId=synthetic-lesson');
  const lesson=page.getByRole('textbox',{name:'Lesson title',exact:true});await lesson.fill('Unfinished lesson');
  await link('Back').click();await page.getByRole('button',{name:/At the market/}).click();assert.equal(await lesson.inputValue(),'Unfinished lesson');
  await page.reload();await lesson.waitFor();assert.equal(await lesson.inputValue(),'At the market');
  await open('role=beta&tab=schedule');await waitText('Activities');assert.equal(await link('Schedule').count(),0);
  await open('role=plus&tab=settings');await waitText('Student classroom tabs');
  await open('role=plus&archived=1&tab=students&view=roster',390);await assertOverflow();assert.equal(await page.getByRole('button',{name:'Remove',exact:true}).first().isDisabled(),true);
  for(const width of [390,320]){
    for(const tab of ['students&view=homework','students&view=roster','lesson','schedule','stream','settings']){
      await open('role=plus&tab='+tab,width);await assertOverflow();
    }
  }
  await open('role=plus&tab=students&view=roster',390);
  await page.screenshot({path:'../output/teacher-workspace-qa/class-hub-roster-390.png',fullPage:true});
  console.log('Lesson deep-link, draft retention, role gates and phone subview bounds passed');
  assert.equal(errors.length,0,errors.join('\n')); console.log('No page exceptions');
}catch(error){console.error(error);console.error((await page.locator('body').innerText()).slice(0,2200));console.error(errors);process.exitCode=1;}
finally{await browser.close();}
