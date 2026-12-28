// Synthetic app-entry QA using actual desk/shell and class hub components.
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
const origin='http://127.0.0.1:'+(process.env.PORT||4319);
const engines=[['Chromium',chromium,process.env.WKE_BROWSER_EXECUTABLE?{executablePath:process.env.WKE_BROWSER_EXECUTABLE}:{}],['WebKit',webkit,{}]];
for(const [name,engine,options] of engines.filter(([engine])=>!process.env.WKE_DESK_ENGINE||engine===process.env.WKE_DESK_ENGINE)){
  const browser=await engine.launch({headless:true,...options});
  try{
    for(const viewport of [{width:1440,height:900},{width:1024,height:768},{width:390,height:844},{width:320,height:700}].filter(v=>!process.env.WKE_DESK_WIDTH||v.width===Number(process.env.WKE_DESK_WIDTH))){
      const context=await browser.newContext({viewport,hasTouch:viewport.width<700});
      const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
      const desk=page.locator('[data-teaching-desk]');const nav=page.getByRole('navigation',{name:'Teacher workspace'});
      const open=async(query)=>{await page.goto(origin+'/teacher?'+query);await desk.waitFor();};
      const dims=()=>page.evaluate(()=>({root:[innerWidth,document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerHeight], content:[...document.querySelectorAll('[data-teacher-content],[data-teacher-workspace-scroll]')].map(el=>[el.clientWidth,el.scrollWidth])}));
      const noOverflow=async()=>{const d=await dims();assert.ok(d.root[1]<=d.root[0]+1,JSON.stringify(d));assert.ok(d.root[2]<=d.root[3]+1,JSON.stringify(d));for(const [c,s] of d.content)assert.ok(s<=c+1,JSON.stringify(d));};
      try{
        for(const role of ['beta','light','plus','admin']){
          await open('role='+role);await noOverflow();
          for(const label of ['Teach','Plan','Resources','Students'])await nav.getByRole('link',{name:label,exact:true}).waitFor();
          assert.equal(await nav.getByRole('link',{name:'Admin',exact:true}).count(),role==='admin'?1:0);
          const canHost=role==='plus'||role==='admin';
          assert.equal(await desk.getByRole('link',{name:'Open live room',exact:true}).count(),canHost||role==='beta'?1:0);
          assert.equal(await desk.getByRole('heading',{name:'Your teaching week'}).count(),role==='beta'?0:1);
          if(canHost)await desk.getByRole('button',{name:'Start unscheduled class',exact:true}).waitFor();
          if(role==='beta')await desk.getByRole('button',{name:'Start or resume class',exact:true}).waitFor();
          await nav.getByRole('button',{name:'More resources tools'}).click();
          await nav.getByRole('link',{name:'My activities',exact:true}).waitFor();
          await nav.getByRole('link',{name:'Create activity',exact:true}).waitFor();
          await nav.getByRole('link',{name:'Documents & slides',exact:true}).waitFor();
          const menu=await nav.getByRole('link',{name:'My activities',exact:true}).boundingBox();assert.ok(menu.x>=0 && menu.x+menu.width<=viewport.width+1,JSON.stringify(menu));
          await nav.getByRole('button',{name:'More resources tools'}).press('Escape');
          await nav.getByRole('link',{name:'Plan',exact:true}).click();await page.getByRole('heading',{name:'Plan',exact:true}).waitFor();await noOverflow();
          const choose=page.getByRole('region',{name:'Choose a class'});
          const planLink=choose.getByRole('link',{name:'Lessons English Explorers',exact:true});await planLink.click();
          await page.waitForURL(/tab=lesson/);await page.getByRole('link',{name:'Back',exact:true}).click();await page.getByRole('heading',{name:'Plan',exact:true}).waitFor();
          await nav.getByRole('link',{name:'Teach',exact:true}).click();await desk.waitFor();
          await desk.getByRole('link',{name:'Finish assigning',exact:true}).click();await page.waitForURL(/view=homework/);await page.getByRole('link',{name:'Back',exact:true}).click();await desk.waitFor();
          await noOverflow();
        }
        await open('role=plus&state=early');await desk.getByRole('button',{name:'Start class for students',exact:true}).waitFor();const pickerBounds=await desk.getByLabel("Today's lesson (optional)").boundingBox();assert.ok(pickerBounds.width>=128,JSON.stringify(pickerBounds));
        await open('role=plus&state=live');await desk.getByRole('button',{name:'Resume class',exact:true}).waitFor();
                await page.getByRole('button',{name:'Settings',exact:true}).focus();await page.getByRole('button',{name:'Settings',exact:true}).press('Enter');
        await page.getByRole('group',{name:'Accent tint'}).getByRole('button',{name:'Blue',exact:true}).click();
        await page.getByRole('button',{name:'Settings',exact:true}).press('Escape');
        if(viewport.width<700){const owner=page.locator('[data-teacher-workspace-scroll]');await owner.evaluate(e=>e.scrollTop=e.scrollHeight);await page.getByText('Print & offline',{exact:true}).waitFor();assert.equal(await owner.evaluate(e=>e.scrollTop>0),true);await owner.evaluate(e=>e.scrollTop=0);}
        await page.screenshot({path:'../output/teacher-workspace-qa/teaching-desk-'+name+'-'+viewport.width+'.png',fullPage:false});
        await open('role=plus&state=none');await desk.getByRole('button',{name:'Start unscheduled class',exact:true}).click();await page.getByRole('alertdialog').waitFor();
        assert.equal((await page.evaluate(()=>window.__fixtureCalls)).filter(c=>c.method==='POST').length,0);
        await page.getByRole('alertdialog').getByRole('button',{name:'Cancel'}).click();
        await open('role=plus&noClasses=1');await desk.getByRole('link',{name:'Create class',exact:true}).waitFor();assert.equal(await desk.getByRole('button',{name:'Start unscheduled class',exact:true}).count(),0);
        await open('role=plus&archived=1');await desk.getByText('No active classes. Open All classes to find archived work.').waitFor();
        await open('role=plus&schedule=error&workFailed=1&classesFailed=1');await desk.getByText('Recent assignments could not be loaded.',{exact:false}).waitFor();assert.equal(await desk.getByText('No scheduled meetings in the next 7 days.',{exact:false}).count(),0);
        assert.equal(errors.length,0,errors.join('\n'));
        console.log(name+' '+viewport.width+'px: all four roles, route inventory, back from Plan/Students, launch states, empty/archive/error, no overflow.');
      }catch(error){console.error(name,viewport,page.url(),(await page.locator('body').innerText()).slice(0,2000));throw error;}
      finally{await context.close();}
    }
  }finally{await browser.close();}
}
