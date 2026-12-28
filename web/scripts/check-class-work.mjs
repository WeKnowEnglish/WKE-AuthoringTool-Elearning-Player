// Actual class hub and assignment UI with local synthetic records and action stubs only.
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
const origin='http://127.0.0.1:'+(process.env.PORT||4319);
const base=origin+'/teacher/classes/synthetic-class?tab=students&view=homework&workFixture=1';
for(const [label,engine] of [['chromium',chromium],['webkit',webkit]]){
  const browser=await engine.launch({headless:true});
  try{
    for(const width of [1440,390,320]){
      const context=await browser.newContext({viewport:{width,height:width===1440?900:width===390?844:700},hasTouch:width<700});
      const page=await context.newPage(), errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      const work=page.locator('[data-class-work]'), editor=page.locator('[data-work-editor]');
      const open=async query=>{await page.goto(base+'&'+query);await work.waitFor();};
      const noOverflow=async()=>{const d=await page.evaluate(()=>({w:innerWidth,doc:document.documentElement.scrollWidth,root:[...document.querySelectorAll('[data-teacher-content],[data-teacher-workspace-scroll],[data-class-work],[data-work-editor]')].filter(e=>e.getClientRects().length).map(e=>[e.clientWidth,e.scrollWidth])}));assert.ok(d.doc<=d.w+1,JSON.stringify(d));assert.ok(d.root.every(([w,s])=>s<=w+1),JSON.stringify(d));};
      const actions=()=>page.evaluate(()=>window.__syntheticWork.calls);
      const draft=()=>work.locator('details').filter({hasText:'Drafts'});
      const closed=()=>work.locator('details').filter({hasText:'Closed work'});
      for(const role of ['beta','light','plus','admin']){
        await open('role='+role);await noOverflow();
        assert.equal(await work.locator('[data-assignment-status="assigned"]:visible').count(),2);
        assert.equal(await work.locator('[data-assignment-status="draft"]:visible').count(),0);
        assert.equal(await work.locator('[data-assignment-status="closed"]:visible').count(),0);
        await work.getByText('Done 1/3',{exact:true}).waitFor();
        await work.getByText('Done 0/2',{exact:true}).waitFor();
        await work.getByText('Due Jan 8, 2027',{exact:false}).first().waitFor();
        assert.equal(await work.getByRole('button',{name:'Assign work',exact:true}).count(),1);
        if((width===390&&role==='beta')||(width===1440&&role==='plus')||(width===320&&role==='beta')) await page.screenshot({path:'../output/teacher-workspace-qa/class-work-'+label+'-'+width+'-'+role+'.png'});
        await draft().locator('summary').click();await work.getByRole('button',{name:/^Practice at the market/}).waitFor();
        await closed().locator('summary').click();await work.getByRole('button',{name:/^Last week/}).waitFor();
        await work.getByRole('button',{name:/^Market vocabulary quiz/}).click();await editor.waitFor();await noOverflow();
        assert.equal(await editor.getByLabel('Activity type').inputValue(),'pack_quiz');
        assert.equal(await editor.getByRole('option',{name:'Note / reminder',exact:true}).count(),['beta','light'].includes(role)?0:1);
        const completion=editor.getByText(['beta','light'].includes(role)?'Done 1':'Finished (1)',{exact:true});await completion.waitFor();
        await editor.getByRole('textbox',{name:'Title',exact:true}).fill('Synthetic unsaved edit');
        await page.getByRole('button',{name:'Roster',exact:true}).click();await page.getByText('Alex',{exact:true}).first().waitFor();
        await page.getByRole('button',{name:'Homework',exact:true}).click();
        assert.equal(await editor.getByRole('textbox',{name:'Title',exact:true}).inputValue(),'Synthetic unsaved edit');
        await editor.getByRole('button',{name:'Back to assignments'}).click();await work.waitFor();
        await work.getByRole('button',{name:/^Describe your shopping list/}).click();
        await editor.getByRole('link',{name:'Read student writing',exact:true}).waitFor();
        await editor.getByRole('button',{name:'Back to assignments'}).click();await work.waitFor();
        assert.equal((await actions()).length,0);
      }
      await open('role=plus');
      await work.getByRole('button',{name:'Assign work',exact:true}).click();await editor.waitFor();
      await editor.getByRole('textbox',{name:'Title',exact:true}).fill('Synthetic new writing');
      await editor.getByLabel('Activity type').selectOption('writing_prompt');
      await editor.getByRole('textbox',{name:'Writing prompt',exact:true}).fill('Describe your favourite book.');
      await editor.getByLabel('Due date (optional)').fill('2027-01-09T13:00');
      await editor.getByRole('checkbox',{name:'Everyone in this class'}).uncheck();
      await editor.getByRole('checkbox',{name:'Jamie'}).uncheck();
      await editor.getByRole('button',{name:'Save & assign',exact:true}).click();await work.waitFor();
      const saved=(await actions()).find(x=>x.name==='saveClassHomework').value;
      assert.equal(saved.status,'assigned');assert.equal(saved.payload.type,'writing_prompt');assert.equal(saved.targetStudentIds.length,2);
      await work.getByRole('button',{name:/^Synthetic new writing/}).click();await editor.waitFor();
      await editor.getByLabel('Status',{exact:true}).selectOption('closed');
      await editor.getByRole('button',{name:'Save',exact:true}).click();await work.waitFor();
      assert.equal((await actions()).filter(x=>x.name==='saveClassHomework').at(-1).value.status,'closed');
      await closed().locator('summary').click();
      await work.getByRole('button',{name:/^Synthetic new writing/}).click();await editor.waitFor();
      await editor.getByRole('button',{name:'Delete',exact:true}).click();await page.getByRole('alertdialog').waitFor();
      assert.equal((await actions()).filter(x=>x.name==='deleteClassHomework').length,0);
      await page.getByRole('button',{name:'Delete homework',exact:true}).click();await work.waitFor();
      assert.equal((await actions()).filter(x=>x.name==='deleteClassHomework').length,1);
      await open('role=plus&empty=1');await work.getByText('No students',{exact:true}).first().waitFor();
      await work.getByRole('button',{name:'Assign work',exact:true}).click();await editor.waitFor();
      await editor.getByRole('textbox',{name:'Title',exact:true}).fill('Empty class check');
      await editor.getByLabel('Activity type').selectOption('writing_prompt');
      await editor.getByRole('textbox',{name:'Writing prompt',exact:true}).fill('Write two sentences.');
      await editor.getByRole('button',{name:'Save & assign',exact:true}).click();await page.getByRole('alertdialog').waitFor();
      assert.equal((await actions()).filter(x=>x.name==='saveClassHomework').length,0);
      await page.getByRole('button',{name:'Cancel',exact:true}).click();
      await open('role=plus&archived=1');assert.equal(await work.getByRole('button',{name:'Assign work',exact:true}).count(),0);
      await work.getByRole('button',{name:/^Market vocabulary quiz/}).click();await editor.waitFor();
      assert.ok(await editor.getByLabel('Activity type').isDisabled());assert.ok(await editor.getByRole('button',{name:'Delete',exact:true}).isDisabled());
      assert.equal(errors.length,0,errors.join('\n'));
      console.log(label+' '+width+'px: all four roles; draft/closed groups, due/completion, roster retention, source selection, assign/save/close/delete, empty confirmation, archived read-only, width.');
      await context.close();
    }
  } finally{await browser.close();}
}
