// Local-only acceptance for actual result route components and stub action calls.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import path from "node:path";
const origin='http://127.0.0.1:'+(process.env.PORT||4520), out=path.resolve(import.meta.dirname,'../../output/teacher-homework-review-qa');
const kinds=['assessment-results','homework-collection-results','homework-template-results','homework-writing-results'];
const route=kind=>`${origin}/teacher/classes/fixture-class/${kind}/fixture-homework?role=plus`;
for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
 const browser=await engine.launch({executablePath:process.env[name==='Chromium'?'QA_CHROMIUM_EXECUTABLE':'QA_WEBKIT_EXECUTABLE']});
 try{for(const width of [1440,390,320]){
  const page=await browser.newPage({viewport:{width,height:width<700?844:900},hasTouch:width<700,deviceScaleFactor:1});
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem('wke.teacher.theme.v1',JSON.stringify({mode:'light',tint:'blue'})));
  const review=page.locator('[data-homework-review]');
  const detail=review.getByRole('region',{name:"Selected student's work"});
  const active=detail.locator("[data-review-student]:visible");
  const roster=review.getByRole('complementary',{name:'Students'});
  const pick=name=>roster.getByRole('button',{name:new RegExp('^'+name+'\\b')});
  const overflow=async()=>{const bounds=await page.evaluate(()=>({root:document.documentElement.scrollWidth,inner:innerWidth,body:window.scrollY,owners:[...document.querySelectorAll('[data-teacher-content],[data-teacher-workspace-scroll]')].map(e=>[e.scrollWidth,e.clientWidth])}));assert.ok(bounds.root<=bounds.inner+1&&bounds.body===0,JSON.stringify(bounds));for(const [scroll,client] of bounds.owners)assert.ok(scroll<=client+1,JSON.stringify(bounds));};
  for(const kind of kinds){
   await page.goto(route(kind));await review.waitFor();await overflow();
   await review.getByText('3 of 5',{exact:true}).waitFor();assert.equal(await pick('Unassigned student').count(),0);
   await pick('Maya').click();await detail.getByRole('heading',{name:'Maya',exact:true}).waitFor();
   await pick('Noor').click();await detail.getByText('No work has been saved by this student yet.').waitFor();await page.goBack();await detail.getByRole('heading',{name:'Maya',exact:true}).waitFor();await page.goForward();await detail.getByRole('heading',{name:'Noor',exact:true}).waitFor();await detail.getByRole('button',{name:'Previous',exact:true}).click();
   await pick('Maya').click();await overflow();
   if(kind==='homework-writing-results'){await active.getByText('I brush my teeth before breakfast.',{exact:true}).waitFor();assert.equal(await detail.getByRole('button',{name:/Save grade|Save review/}).count(),0);continue;}
   await roster.getByRole('button',{name:'To review (2)',exact:true}).click();assert.equal(await pick('Noor').count(),0);await roster.getByRole('button',{name:'All (5)',exact:true}).click();await pick('Maya').click();
   if(kind==='assessment-results'){
    await active.getByLabel('Activity part').selectOption({label:'Speaking recordings'});await detail.getByRole('button',{name:'Return speaking result'}).click();await active.getByText('Choose a score from 0 to 5 for every speaking part.').waitFor();
    for(const label of ['Differences','Questions','Story'])await active.getByLabel(label,{exact:true}).selectOption('4');await active.getByLabel('Feedback for the student').fill('Great sequence.');await detail.getByRole('button',{name:'Return speaking result'}).click();await active.getByText('Review returned to student').waitFor();
   }else{
    const isCollection=kind==='homework-collection-results';const part=isCollection?'Writing':'Picture writing';await detail.getByRole('button',{name:part,exact:true}).click();await active.getByText('I brush my teeth before breakfast.',{exact:true}).waitFor();
    const score=active.getByRole('spinbutton',{name:new RegExp(part+' score')});await score.fill('6');const save=detail.getByRole('button',{name:isCollection?'Save review':'Save grade',exact:true});await save.click();await active.getByText(/needs a whole-number score/).waitFor();
    await score.fill('4');await active.getByLabel('Overall feedback').fill('Great sequence.');await pick('Leo').click();await pick('Maya').click();assert.equal(await score.inputValue(),'4');assert.equal(await active.getByLabel('Overall feedback').inputValue(),'Great sequence.');await save.click();await active.getByText('Grade and feedback saved.').waitFor();
    if(isCollection && (width===1440||width===390)){await page.evaluate(()=>{const el=document.querySelector('[data-teacher-content]');if(el)el.scrollTop=0;const mobile=document.querySelector('[data-teacher-workspace-scroll]');if(mobile)mobile.scrollTop=0;});await page.screenshot({path:path.join(out,`teacher-review-${name}-${width}.png`),fullPage:false});if(width<700){await detail.evaluate(el=>el.scrollIntoView({block:"start"}));await page.screenshot({path:path.join(out,`teacher-review-${name}-${width}-detail.png`),fullPage:false});}}
    await page.goto(route(kind)+'&fail=1');await review.waitFor();await pick('Maya').click();await active.getByRole('spinbutton',{name:new RegExp(part+' score')}).fill('3');await detail.getByRole('button',{name:isCollection?'Save review':'Save grade',exact:true}).click();await active.getByText('Synthetic save failure').waitFor();
   }
   await overflow();assert.ok((await page.evaluate(()=>window.__fixtureCalls??[])).length>0);
  }
  for(const role of ['foreign','student','anonymous']){await page.goto(route(kinds[1]).replace('role=plus','role='+role));await page.getByRole('alert').getByText('Access denied or missing record').waitFor();assert.equal(await page.evaluate(()=>window.__fixtureRosterRead===true),false);}
  console.log(name,width,'all four result routes, selected real rows, back/forward, grading validation/success/failure, ownership and viewport passed');await page.close();
 }}finally{await browser.close()}
}
