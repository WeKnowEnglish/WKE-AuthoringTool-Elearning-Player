// Synthetic user-entry acceptance for browser and app Back/Forward. Start
// preview-teacher-workspace.mjs. No hosted accounts, real data or API writes.
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
const origin='http://127.0.0.1:'+(process.env.PORT||4319);
const classPath='/teacher/classes/synthetic-class';
const initial=origin+classPath+'?role=plus';
const engines=process.env.WKE_BROWSER_EXECUTABLE?[['Chromium',chromium,{executablePath:process.env.WKE_BROWSER_EXECUTABLE}],['WebKit',webkit,{}]]:[['Chromium',chromium,{}],['WebKit',webkit,{}]];
for(const [engine,browserType,options] of engines){
  const browser=await browserType.launch({headless:true,...options});
  try{
    for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
      const context=await browser.newContext({viewport,hasTouch:viewport.width<700});
      const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
      const hub=page.locator('[data-class-hub]');
      const link=name=>hub.getByRole('link',{name,exact:true});
      const button=name=>hub.getByRole('button',{name,exact:true});
      const back=()=>link('Back').click();
      const lesson=hub.getByRole('textbox',{name:'Lesson title',exact:true});
      const draft=hub.getByRole('textbox',{name:'Title',exact:true});
      const expectRoute=async(tab,view,lessonId)=>page.waitForFunction(({tab,view,lessonId})=>{const q=new URLSearchParams(location.search);return q.get('tab')===tab&&q.get('view')===view&&q.get('lessonId')===lessonId},{tab:tab??null,view:view??null,lessonId:lessonId??null});
      const overview=async()=>{await expectRoute();await link('Lessons').waitFor();};
      try{
        await page.goto(origin+'/teacher/classes?role=plus');
        await page.getByRole('link',{name:/English Explorers/}).click();await hub.waitFor();await overview();
        await link('Classes').click();await page.getByRole('heading',{name:'Classes',exact:true}).waitFor();
        await page.goForward();await hub.waitFor();await overview();
        await link('Homework').click();await expectRoute('students','homework');
        await hub.getByRole('button',{name:/^Practice at the market/}).click();await draft.fill('Synthetic unsaved homework');
        const length=await page.evaluate(()=>history.length);await button('Homework').click();assert.equal(await page.evaluate(()=>history.length),length);
        await button('Roster').click();await expectRoute('students','roster');await hub.getByText('Alex',{exact:true}).waitFor();
        await page.goBack();await expectRoute('students','homework');await draft.waitFor();assert.equal(await draft.inputValue(),'Synthetic unsaved homework');
        await page.goForward();await expectRoute('students','roster');await hub.getByText('Alex',{exact:true}).waitFor();
        await back();await expectRoute('students','homework');await draft.waitFor();assert.equal(await draft.inputValue(),'Synthetic unsaved homework');
        await back();await overview();
        // A fresh child route after Back discards the forward branch, but the
        // same-class editor has not unmounted. Other routes are real links.
        await link('Homework').click();await draft.waitFor();assert.equal(await draft.inputValue(),'Synthetic unsaved homework');
        await back();await overview();
        await link('Schedule a class').click();await expectRoute('schedule');await back();await overview();
        await link('Class updates').click();await expectRoute('stream');await back();await overview();
        const beforeOptions=await page.evaluate(()=>history.length);
        await hub.locator('summary[aria-label="Class options"]').click();assert.equal(await page.evaluate(()=>history.length),beforeOptions);
        await link('Student classroom settings').click();await expectRoute('settings');await back();await overview();
        await link('Lessons').click();await expectRoute('lesson');await hub.getByRole('button',{name:/At the market/}).click();await expectRoute('lesson',null,'synthetic-lesson');await lesson.fill('Synthetic unsaved lesson');
        await page.goBack();await expectRoute('lesson');await hub.getByRole('button',{name:/At the market/}).waitFor();
        await page.goForward();await expectRoute('lesson',null,'synthetic-lesson');await lesson.waitFor();assert.equal(await lesson.inputValue(),'Synthetic unsaved lesson');
        await button('Back to lessons').click();await expectRoute('lesson');await hub.getByRole('button',{name:/At the market/}).waitFor();
        await page.goForward();await expectRoute('lesson',null,'synthetic-lesson');await lesson.waitFor();assert.equal(await lesson.inputValue(),'Synthetic unsaved lesson');
        await back();await expectRoute('lesson');await back();await overview();
        // Direct editor link has arbitrary earlier browser entries, which must
        // never be traversed by app Back; fallback replaces the current entry.
        await page.goto(initial+'&tab=lesson&lessonId=synthetic-lesson');await lesson.waitFor();await lesson.fill('Direct link draft');
        const directLength=await page.evaluate(()=>history.length);
        await button('Back to lessons').click();await expectRoute('lesson');assert.equal(await page.evaluate(()=>history.length),directLength);
        await hub.getByRole('button',{name:/At the market/}).click();await lesson.waitFor();assert.equal(await lesson.inputValue(),'Direct link draft');
        await page.goto(initial+'&tab=students&view=roster');await expectRoute('students','roster');await link('Back').waitFor();
        const directRosterLength=await page.evaluate(()=>history.length);await back();await overview();assert.equal(await page.evaluate(()=>history.length),directRosterLength);
        assert.equal((await page.evaluate(()=>window.__fixtureCalls)).filter(x=>x.method!=='GET').length,0);
        assert.equal(errors.length,0,errors.join('\n'));
        console.log(`${engine} ${viewport.width}px: Classes entry, Back/Forward, all class subviews, direct links and unsaved drafts passed.`);
      }catch(error){console.error(engine,viewport,page.url(),(await page.locator('body').innerText()).slice(0,1800));throw error;}
      finally{await context.close();}
    }
  }finally{await browser.close();}
}
