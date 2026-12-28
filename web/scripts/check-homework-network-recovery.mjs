// Browser offline/slow transport, actual learner routes; auth and storage are synthetic.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
const origin='http://127.0.0.1:'+(process.env.PORT||4538);
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch({executablePath:process.env[name==='chromium'?'QA_CHROMIUM_EXECUTABLE':'QA_WEBKIT_EXECUTABLE']});
 try{
  for(const [portal,band] of [['primary','a1'],['secondary','a2']]){
   const context=await browser.newContext({viewport:{width:name==='webkit'?390:1440,height:844}});
   const page=await context.newPage();
   const start=()=>page.getByRole('button',{name:'Start homework',exact:true}).click();
   const open=async(id)=>{await page.goto(origin+'/'+portal+'/homework/'+id+'?band='+band+'&student=network-'+portal+'&transport=1');await start()};
   await open('collection');
   const text=page.getByRole('textbox').first();
   await text.fill('My answer survives a real offline browser.');
   await context.setOffline(true);
   await page.getByRole('button',{name:'Save draft',exact:true}).click();
   await page.getByRole('button',{name:'Retry save',exact:true}).waitFor();
   assert.equal(await text.inputValue(),'My answer survives a real offline browser.');
   assert.equal(await page.evaluate(()=>localStorage.getItem('wke-fixture-collection:network-'+location.pathname.split('/')[1]+':collection')),null);
   await context.setOffline(false);
   await page.reload();await start();
   assert.equal(await text.inputValue(),'My answer survives a real offline browser.');
   let release;
   const gate=new Promise(resolve=>{release=resolve});
   let entered;
   const requested=new Promise(resolve=>{entered=resolve});
   await page.route('**/fixture-transport',async route=>{entered();await gate;await route.continue()});
   const before=await page.evaluate(()=>window.__fixtureActions.length);
   const save=page.getByRole('button',{name:'Save & continue',exact:true});
   await save.click();await requested;
   assert.equal(await text.isDisabled(),true);
   // Repeated clicks while the real request is held cannot enqueue another save.
   await page.evaluate(()=>{for(const b of document.querySelectorAll('button'))if(b.textContent.includes('Saving')){b.click();b.click();}});
   release();
   await page.getByRole('radio',{name:'Apple',exact:true}).waitFor();
   assert.equal((await page.evaluate(()=>window.__fixtureActions.length))-before,1);
   await page.unroute('**/fixture-transport');
   await page.getByRole('radio',{name:'Apple',exact:true}).check();
   await context.setOffline(true);
   await page.getByRole('button',{name:'Submit homework',exact:true}).click();
   await page.getByRole('button',{name:'Retry submission',exact:true}).waitFor();
   assert.equal(await page.getByRole('heading',{name:'Homework submitted',exact:true}).count(),0);
   await context.setOffline(false);
   await page.getByRole('button',{name:'Retry submission',exact:true}).click();
   await page.getByText('Homework submitted',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>localStorage.getItem('wke-fixture-collection:network-'+location.pathname.split('/')[1]+':collection:commits')),'1');
   await open('writing');
   const writing=page.getByRole('textbox',{name:'Your writing'});
   await writing.fill('My writing also survives a disconnected browser.');
   await context.setOffline(true);
   await page.getByRole('button',{name:'Save draft',exact:true}).click();
   await page.getByRole('button',{name:'Retry save',exact:true}).waitFor();
   await context.setOffline(false);
   await page.reload();await start();
   assert.equal(await writing.inputValue(),'My writing also survives a disconnected browser.');
   await page.getByRole('button',{name:'Save draft',exact:true}).click();
   await page.getByText('Draft saved.',{exact:true}).waitFor();
   await page.goto(origin+'/'+portal+'?band='+band);
   await page.goBack();await start();
   assert.equal(await writing.inputValue(),'My writing also survives a disconnected browser.');
   console.log(name+' '+portal+': browser offline draft/submit, reconnect+reload, held slow save, repeated clicks, one commit and browser-back writing recovery passed; synthetic auth/data.');
   await context.close();
  }
 }finally{await browser.close()}
}
