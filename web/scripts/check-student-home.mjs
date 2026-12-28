import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import path from 'node:path';
const origin='http://127.0.0.1:'+(process.env.PORT||4394);
const output=path.resolve('../output/student-home-qa');
for(const [engineName,engine] of [['Chromium',chromium],['WebKit',webkit]].filter(([name])=>!process.env.WKE_HOME_ENGINE||name===process.env.WKE_HOME_ENGINE)){
 const browser=await engine.launch({headless:true});
 try{for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:700}].filter(v=>!process.env.WKE_HOME_WIDTH||v.width===Number(process.env.WKE_HOME_WIDTH))){
 const context=await browser.newContext({viewport,hasTouch:viewport.width<700}); const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const home=page.locator('[data-student-home-shell]');
 const dims=()=>page.evaluate(()=>({doc:[innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight],main:[document.querySelector('[data-student-home-scroll]').clientWidth,document.querySelector('[data-student-home-scroll]').scrollWidth],nav:document.querySelector('[data-student-home-shell] nav').getBoundingClientRect().bottom}));
 const assertNoAutomatic=async()=>{const result=await page.evaluate(()=>({keys:Object.keys(localStorage).filter(k=>/daily-quests|secondary-vocab-today-session/.test(k)),writes:window.__fixtureCalls.filter(c=>c.method==='POST')}));assert.deepEqual(result,{keys:[],writes:[]});};
 const open=async(band,query='')=>{await page.goto(`${origin}/${band}${query?'?'+query:''}`);await home.waitFor();await home.getByRole('heading',{name:band==='primary'?'Hi, Leo!':'Hi, Alex!'}).waitFor();await home.getByRole('heading',{name:'My class',exact:true}).waitFor();await home.getByRole('heading',{name:'Explore',exact:true}).waitFor();assert.equal(await page.getByRole('dialog').count(),0);const d=await dims();assert.ok(d.doc[2]<=d.doc[0]+1&&d.doc[3]<=d.doc[1]+1&&d.main[1]<=d.main[0]+1&&d.nav<=d.doc[1]+1,JSON.stringify(d));assert.equal(await home.getByText(/\bXP\b|\bGold\b|Daily goal|Continue learning|Level 1/i).count(),0);await assertNoAutomatic();};
 try{for(const band of ['primary','secondary']){
  await open(band,'state=none');if(band==='primary')assert.equal(await page.evaluate(()=>localStorage.getItem('wke.vocabResumeSpine')),null);await home.getByRole('heading',{name:'Your work'}).waitFor();await home.getByRole('button',{name:'Join class',exact:true}).click();await page.getByRole('dialog',{name:'My classes'}).waitFor();await page.getByRole('button',{name:'Close class selector'}).click();await assertNoAutomatic();
  await open(band,'work=empty');assert.equal(await home.getByRole('link',{name:'View class'}).getAttribute('href'),`/${band}/class/00000000-0000-4000-8000-000000000011`);await home.getByText(/No assignments right now/).waitFor();
  await open(band,'state=multiple');await home.getByRole('button',{name:'Switch class'}).click();await page.getByRole('dialog').getByRole('button',{name:/Elm Class/}).click();await page.getByRole('button',{name:'Close class selector'}).click();await home.getByRole('button',{name:'Join class',exact:true}).waitFor();assert.equal(await home.getByRole('link',{name:'View class'}).first().getAttribute('href'),`/${band}/class/00000000-0000-4000-8000-000000000012`);await assertNoAutomatic();
  await open(band,'state=live');const assignment=band==='primary'?'Mia’s Morning':'The Group Chat Dilemma';await home.getByText(assignment,{exact:true}).first().waitFor();assert.ok(await home.locator(`a[href="/${band}/homework/00000000-0000-4000-8000-000000000021"]`).count()>0);
  await home.getByRole('button',{name:'Profile and settings'}).count().then(async count=>{if(count)await home.getByRole('button',{name:'Profile and settings'}).click();else await home.locator('summary[aria-label="Profile and settings"]').click()});await home.getByText('My progress',{exact:true}).waitFor();await page.keyboard.press('Escape');await page.evaluate(()=>document.activeElement?.blur());
  await page.screenshot({path:path.join(output,`${band}-${engineName}-${viewport.width}.png`),fullPage:false});
  await home.getByRole('button',{name:'Join class',exact:true}).click();await page.waitForURL('**/virtual-classroom/vcs_DEMO01');assert.equal(await page.evaluate(()=>window.__fixtureCalls.filter(c=>c.method==='POST'&&c.url.includes('/api/virtual-classroom/join')).length),1);
  await open(band,'state=live&runtime=beta');await home.getByRole('button',{name:'Join class',exact:true}).click();await page.waitForURL('**/beta-live/demo?invite=synthetic');assert.equal(await page.evaluate(()=>window.__fixtureCalls.filter(c=>c.method==='POST').length),0);
  if(band==='primary'){
    await open('primary');await home.getByRole('button',{name:/Learn words/}).click();await page.waitForURL(/nav=vocabulary/);await page.goBack();await home.waitFor();await assertNoAutomatic();
    assert.equal(await home.getByRole('link',{name:/Read Pick up/}).getAttribute('href'),'/primary/learn/easy-readers/where-is-milo');
  }else{await open('secondary');assert.equal(await home.getByRole('link',{name:/Learn words/}).getAttribute('href'),'/secondary/learn/words');assert.equal(await home.getByRole('link',{name:/Practice Try/}).getAttribute('href'),'/secondary/learn');}
  console.log(`${engineName} ${viewport.width}px ${band}: enrolled/live/no-class, work, links, class switching, no automatic sessions/quests, and no overflow.`);
 }}catch(error){console.error(engineName,viewport,page.url(),(await page.locator('body').innerText()).slice(0,1800));throw error;}finally{await context.close()}
 }}finally{await browser.close()}
}
