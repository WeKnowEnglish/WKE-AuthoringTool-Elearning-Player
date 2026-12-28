// Student work visual + real page dispatch. Local synthetic records only.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const origin='http://127.0.0.1:'+(process.env.PORT||4516);
for(const [engineName,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch({headless:true});
 try{
  for(const width of [320,390,1440]){
   const context=await browser.newContext({viewport:{width,height:width===1440?900:844},hasTouch:width<700});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const inbox=page.locator('[data-student-work]');
   const player=page.locator('[data-homework-player]');
   const noOverflow=async()=>{const d=await page.evaluate(()=>({w:innerWidth,s:document.documentElement.scrollWidth}));assert.ok(d.s<=d.w+1,JSON.stringify(d));};
   for(const [portal,band] of [['primary','a1'],['secondary','a2']]){
    const base=origin+'/'+portal,query='?band='+band;
    // Class-specific inbox and home share the same real component and links.
    await page.goto(base+'/class/synthetic-class'+query);await inbox.waitFor();await noOverflow();
    assert.equal(await inbox.getByRole('link',{name:'Start next',exact:true}).count(),1);
    assert.ok((await inbox.getByRole('link',{name:'Start next',exact:true}).getAttribute('href')).includes('/'+portal+'/homework/quiz'));
    assert.equal(await inbox.getByText('Yesterday’s words',{exact:true}).isVisible(),false);
    await inbox.locator('summary').filter({hasText:'Completed'}).click();await inbox.getByText('Yesterday’s words',{exact:true}).waitFor();
    await inbox.locator('summary').filter({hasText:'Completed'}).click();
    await inbox.locator('summary').filter({hasText:'Closed'}).click();await inbox.getByText('Last week’s work',{exact:true}).waitFor();
    await inbox.locator('summary').filter({hasText:'Closed'}).click();
    await inbox.locator('summary').filter({hasText:'More assignments'}).click();await inbox.getByText('Reading note 4',{exact:true}).waitFor();
    await inbox.locator('summary').filter({hasText:'More assignments'}).click();
    await page.screenshot({path:'../output/student-work-qa/'+engineName+'-'+portal+'-inbox-'+width+'.png'});
    await inbox.getByRole('link',{name:'Start next',exact:true}).click();await player.waitFor();
    assert.equal(await player.getByRole('heading',{name:'School Things',exact:true}).count(),1);
    assert.equal((await player.getByRole('link',{name:'My class',exact:true}).getAttribute('href')).split('?')[0],'/'+portal+'/class/synthetic-class');
    assert.equal((await player.getByRole('link',{name:'Exit to Home'}).getAttribute('href')).split('?')[0],'/'+portal);
    await player.getByRole('button',{name:'Start homework',exact:true}).click();
    await player.getByRole('button',{name:'A notebook',exact:true}).waitFor();await noOverflow();
    assert.equal(await player.getByRole('progressbar').getAttribute('aria-valuemax'),'2');
    await player.getByRole('button',{name:'A bicycle',exact:true}).click();
    await page.getByTestId('mc-quiz-feedback').waitFor();assert.ok(await player.getByRole('button',{name:'A bicycle (incorrect)'}).isDisabled());
    await player.getByRole('button',{name:'A notebook',exact:true}).click();await page.getByTestId('mc-quiz-next').waitFor();
    await page.screenshot({path:'../output/student-work-qa/'+engineName+'-'+portal+'-question-'+width+'.png'});
    await page.getByTestId('mc-quiz-next').click();await player.getByRole('button',{name:'Pencil',exact:true}).click();await page.getByTestId('mc-quiz-next').click();
    await player.getByText('Saved for your teacher.',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.__fixtureActions.filter(x=>x.name==='recordPackQuizHomeworkCompletion').length),1);
    const finishLink=player.getByRole('link',{name:'Back to Home',exact:true});assert.equal((await finishLink.getAttribute('href')).split('?')[0],'/'+portal);
    await finishLink.click();await inbox.waitFor();assert.equal(await inbox.getByRole('link',{name:'Start next',exact:true}).count(),1);
    assert.ok((await inbox.getByRole('link',{name:'Start next',exact:true}).getAttribute('href')).includes('/homework/writing'));
    await inbox.getByRole('link',{name:'Start next',exact:true}).click();await player.getByRole('button',{name:'Start homework',exact:true}).click();
    const writing=page.getByRole('textbox',{name:'Your writing'});await writing.fill('My school has a library.');
    await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.getByText('Draft saved.',{exact:true}).waitFor();
    await page.reload();await player.getByRole('button',{name:'Start homework',exact:true}).click();assert.equal(await writing.inputValue(),'My school has a library.');
    await page.getByRole('button',{name:'Submit',exact:true}).click();await page.getByText('Submitted!',{exact:true}).waitFor();
    await page.goto(base+'/homework/closed'+query);await player.getByText('This assignment is closed. You can still review it.',{exact:true}).waitFor();await player.getByRole('button',{name:'Open homework',exact:true}).click();await player.getByText('Review your class notes.',{exact:true}).waitFor();
    await page.goto(base+query+'&empty=1');await inbox.getByRole('link',{name:'Join Class'}).waitFor();assert.equal(await inbox.getByRole('link',{name:'Start next',exact:true}).count(),0);
    await page.goto(base+query+'&noWork=1');await inbox.getByText('No assignments right now.',{exact:false}).waitFor();
    await page.evaluate(()=>localStorage.clear());
   }
   await page.goto(origin+'/homework/quiz?band=a2');await page.waitForURL(/\/secondary\/homework\/quiz/);await player.waitFor();
   await page.goto(origin+'/secondary/homework/quiz?band=a1');await page.waitForURL(/\/primary\?/);await inbox.waitFor();
   for(const role of ['teacher','anonymous']){await page.goto(origin+'/primary/homework/quiz?band=a1&role='+role);await page.waitForURL(/\/login\?/);await page.getByRole('heading',{name:'Fixture sign-in required'}).waitFor();}
   await page.goto(origin+'/primary/homework/foreign?band=a1');await page.getByRole('heading',{name:'Fixture not found'}).waitFor();
   assert.equal(errors.length,0,errors.join('\n'));
   console.log(engineName+' '+width+'px: both bands, class/home links, actual route dispatch, due/closed/completed groups, quiz feedback/completion, writing draft and submission, role/foreign guards, no overflow.');
   await context.close();
  }
 }finally{await browser.close();}
}
