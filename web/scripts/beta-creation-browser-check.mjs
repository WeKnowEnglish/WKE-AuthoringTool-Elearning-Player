import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const web=path.resolve(process.argv[2]||'');
if(!process.argv[2])throw Error('Usage: node check-creation-browser.mjs <isolated-web-root> <fixture-directory>');
const fixture=path.resolve(process.argv[3]||'outputs/creation-flow/browser-fixture');
const evidence=path.join(fixture,'evidence',new Date().toISOString().replaceAll(/[:.]/g,'-'));await fs.mkdir(evidence,{recursive:true});
const require=createRequire(path.join(web,'package.json'));const {chromium,expect}=require('@playwright/test');
const {publishStudioActivity}=require(path.join(fixture,'publisher.cjs'));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.map':'application/json'};
const server=http.createServer(async(req,res)=>{try{const name=new URL(req.url,'http://localhost').pathname;const candidate=path.resolve(fixture,'.'+decodeURIComponent(name));if(!candidate.startsWith(fixture+path.sep))throw Error('Invalid path');const file=types[path.extname(candidate)]?candidate:path.join(fixture,'index.html');res.setHeader('Content-Type',types[path.extname(file)]||'text/html');res.end(await fs.readFile(file));}catch{res.statusCode=404;res.end('Not found');}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({channel:'msedge',headless:true});const results=[];
const scenarios=['meaning-preview-reopen','cards-mobile','spelling-preview','failed-save-recovery','edit-invalidates-preview','lost-create-confirmation','concurrent-first-save','competing-saved-edits','lost-update-confirmation','shell-scroll-small','shell-scroll-phone','shell-scroll-desktop'];
try{for(const [index,name]of scenarios.entries()){
 const context=await browser.newContext({viewport:name==='shell-scroll-small'?{width:320,height:568}:index===1||name==='shell-scroll-phone'?{width:390,height:844}:{width:1280,height:900}});await context.tracing.start({screenshots:true,snapshots:true,sources:true});
 const page=await context.newPage();page.setDefaultTimeout(12000);const rows=new Map(),events=[],errors=[],blocked=[];let failSave=name==='failed-save-recovery',loseConfirmation=name==='lost-create-confirmation',actions=0;const started=performance.now();
 const owner=`synthetic-${index}`;
 const supabase={from:()=>{let pending,operation='',filters={};const chain={insert:row=>{pending=row;operation='insert';return chain},update:row=>{pending=row;operation='update';return chain},select:()=>chain,eq:(key,value)=>{filters[key]=value;return chain},is:(key,value)=>{filters[key]=value;return chain},single:async()=>{const id=pending.id||crypto.randomUUID();if(rows.has(id))return{data:null,error:{code:'23505',message:'duplicate primary key'}};const row={...pending,id,created_at:new Date().toISOString(),updated_at:new Date().toISOString()};rows.set(id,row);return{data:row,error:null}},maybeSingle:async()=>{const existing=[...rows.values()].find(row=>Object.entries(filters).every(([key,value])=>(key==='source->>studioRevision'?row.source?.studioRevision??null:row[key])===value));if(existing&&operation==='update')Object.assign(existing,pending);return{data:existing??null,error:null}}};return chain;}};
 const result={name,environment:'offline fixture; emulated backend and ownership',status:'running',events,errors,blocked};
 page.on('pageerror',error=>errors.push(error.message.slice(0,3000)));page.on('console',message=>{if(message.type()==='error')events.push({kind:'console-error',message:message.text().slice(0,3000)});});
 await context.route('**/*',async route=>{const request=route.request(),url=new URL(request.url());if(url.origin!==origin){blocked.push({method:request.method(),url:url.origin+url.pathname});return route.abort('blockedbyclient');}
  if(!url.pathname.startsWith('/api/'))return route.continue();const start=performance.now();let status=200,body;
  if(url.pathname==='/api/studio/activities'&&request.method()==='POST'){
   if(failSave){status=503;body={ok:false,error:'Synthetic save failure'};}
   else{const incoming=request.postDataJSON();try{const saved=await publishStudioActivity(supabase,{id:owner},{...incoming,creationKey:incoming.creation_key,...(incoming.expected_revision!==undefined?{expectedRevision:incoming.expected_revision}:{})});body={ok:true,...saved};if(loseConfirmation){loseConfirmation=false;events.push({kind:'lost-confirmation',storedRows:rows.size});return route.abort('failed');}}catch(error){status=error.status||500;body={ok:false,error:error.message};}}
  }else if(url.pathname==='/api/studio/activities'&&request.method()==='GET'){
   const source=url.searchParams.get('source_vocab_list_id');body={ok:true,activities:[...rows.values()].filter(row=>!source||row.source?.vocabListId===source)};
  }else if(url.pathname.startsWith('/api/studio/activities/')&&request.method()==='GET'){
   const row=rows.get(decodeURIComponent(url.pathname.split('/').pop()));status=row?200:404;body=row?{ok:true,...row}:{ok:false,error:'Not owned'};
  }else if(url.pathname==='/api/diagnostics/events'&&request.method()==='POST'){const payload=request.postDataJSON();events.push({kind:'captured-diagnostics',events:payload.events});body={accepted:payload.events.map(event=>event.id)};
  }else{status=403;body={ok:false,error:'Offline fixture prohibits this endpoint'};errors.push(`Unexpected endpoint ${request.method()} ${url.pathname}`);}
  await route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});events.push({kind:'fixture-request',method:request.method(),path:url.pathname,status,handlerMs:Math.round((performance.now()-start)*100)/100});
 });
 async function action(label,run){if(++actions>80||performance.now()-started>90000)throw Error('Session action/time limit exceeded');const start=performance.now();await run();events.push({kind:'scripted-action',label,elapsedMs:Math.round(performance.now()-start)});}
 const click=(name,root=page)=>action(`click ${name}`,()=>root.getByRole('button',{name,exact:true}).click());
 try{
  await action('open synthetic workspace',()=>page.goto(`${origin}/teacher/activity-builder/vocabulary-lists?owner=synthetic-${index}${name.startsWith('shell-scroll')?'&shell=teacher':''}`));
  await click('Use the food-word example');
  if(name==='lost-create-confirmation'){await click('Save to My activities');await expect(page.getByRole('alert')).toContainText('could not be confirmed');assert.equal(rows.size,1);await click('Save to My activities');await expect(page.getByRole('status').first()).toContainText('Saved privately');assert.equal(rows.size,1);}
  if(name==='concurrent-first-save'){const second=await context.newPage();second.setDefaultTimeout(12000);await action('open same device draft in another tab',()=>second.goto(page.url()));await expect(second.getByLabel('Activity name',{exact:true})).toHaveValue('Bakery vocabulary');await action('save identical first draft concurrently',()=>Promise.all([page.getByRole('button',{name:'Save to My activities',exact:true}).click(),second.getByRole('button',{name:'Save to My activities',exact:true}).click()]));await expect(page.getByRole('status').first()).toContainText('Saved privately');await expect(second.getByRole('status').first()).toContainText('Saved privately');assert.equal(rows.size,1);await second.close();}
  if(name==='competing-saved-edits'){
   await click('Save to My activities');await expect(page.getByRole('status').first()).toContainText('Saved privately');const second=await context.newPage();second.setDefaultTimeout(12000);await action('open saved version in second tab',()=>second.goto(page.url()));await expect(second.getByLabel('Activity name',{exact:true})).toHaveValue('Bakery vocabulary');
   await action('edit first tab',()=>page.getByLabel('Activity name',{exact:true}).fill('Newer saved food lesson'));await click('Save to My activities');await expect(page.getByRole('status').first()).toContainText('Saved privately');
   await action('edit stale second tab',()=>second.getByLabel('Activity name',{exact:true}).fill('Stale conflicting food lesson'));await click('Save to My activities',second);await expect(second.getByRole('alert')).toContainText('changed in another tab');assert.equal([...rows.values()][0].title,'Newer saved food lesson');assert.equal(rows.size,1);await second.screenshot({path:path.join(evidence,`${name}-conflict.png`),fullPage:true});
   await click('Review saved version',second);await expect(second.getByText('An unfinished device draft is available')).toBeVisible();await expect(second.getByLabel('Activity name',{exact:true})).toHaveValue('Newer saved food lesson');await click('Keep account version',second);await expect(second.getByRole('status').first()).toContainText('Saved privately');assert.equal([...rows.values()][0].title,'Newer saved food lesson');await second.close();
  }
  if(name==='lost-update-confirmation'){
   await click('Save to My activities');await expect(page.getByRole('status').first()).toContainText('Saved privately');await action('edit saved source',()=>page.getByLabel('Activity name',{exact:true}).fill('Updated food lesson'));loseConfirmation=true;await click('Save to My activities');await expect(page.getByRole('alert')).toContainText('could not be confirmed');const committed=[...rows.values()][0].source.studioRevision;await click('Save to My activities');await expect(page.getByRole('status').first()).toContainText('Saved privately');assert.equal([...rows.values()][0].source.studioRevision,committed);assert.equal(rows.size,1);
  }
  if(failSave){await click('Save to My activities');await expect(page.getByRole('alert')).toContainText('could not be confirmed');assert.equal(rows.size,0);await action('reload draft',()=>page.reload());await expect(page.getByLabel('Activity name',{exact:true})).toHaveValue('Bakery vocabulary');failSave=false;}
  async function checkWheelScroll(label){
   const scroller=page.locator('[data-vocabulary-workspace-scroll]');
   await expect(scroller).toHaveCount(1);
   const box=await scroller.boundingBox();
   await page.mouse.move(box.x+box.width/2,box.y+Math.min(150,box.height/2));
   await page.mouse.wheel(0,-20000);await page.waitForTimeout(250);
   await page.mouse.wheel(0,20000);await page.waitForTimeout(500);
   assert.ok(await scroller.evaluate(el=>el.scrollTop)>100,label+' must scroll using wheel input');
   const footerBox=await page.getByRole('button',{name:label==='try'?'I have checked this practice':'Save to My activities',exact:true}).boundingBox();
   const nav=await page.locator('[data-beta-navigation=true]').boundingBox();
   assert.ok(footerBox.y>=0&&footerBox.y+footerBox.height<=Math.min(box.y+box.height,box.width<640?nav.y:900)+1,label+' save controls must be above navigation');
   await page.screenshot({path:path.join(evidence,name+'-'+label+'-bottom.png')});
   await page.mouse.wheel(0,-20000);await page.waitForTimeout(400);
  }
  if(name.startsWith('shell-scroll'))await checkWheelScroll('prepare');
  await click('Build');
  if(index!==1&&name!=='shell-scroll-small')await action('choose no study cards',()=>page.getByLabel('Study cards',{exact:true}).uncheck());
  if(index===1||index===2||name==='shell-scroll-small'||name==='shell-scroll-phone')await action('choose no meaning questions',()=>page.getByLabel('Meaning questions',{exact:true}).uncheck());
  if(index===2||name==='shell-scroll-phone')await action('choose spelling',()=>page.getByLabel('Spelling practice',{exact:true}).check());
  await click('Build practice');await expect(page.getByRole('region',{name:'Activity preview'})).toBeVisible();
  const preview=page.getByRole('region',{name:'Activity preview'});
  if(index===1||name==='shell-scroll-small'){await action('flip actual card',()=>preview.getByRole('button',{name:'Card front. Tap to flip.',exact:true}).click());await expect(preview.getByRole('button',{name:'Card back. Tap to flip.',exact:true})).toBeVisible();}
  else if(index===2||name==='shell-scroll-phone'){for(const letter of 'bread')await action(`add letter ${letter}`,()=>preview.getByRole('button',{name:new RegExp(`^Add letter ${letter}$`,'i')}).first().click());await expect(preview.getByRole('button',{name:/^Next(?: question →)?$/,exact:true})).toBeEnabled();}
  else{await expect(preview).toContainText('Which word matches this meaning?');await click('cake',preview);await expect(preview.getByRole('button',{name:/^Next(?: question →)?$/,exact:true})).toHaveCount(0);await click('bread',preview);await expect(preview.getByRole('button',{name:/^Next(?: question →)?$/,exact:true})).toBeEnabled();}
  if(name.startsWith('shell-scroll'))await checkWheelScroll('try');
  await page.screenshot({path:path.join(evidence,`${name}-preview.png`),fullPage:true});
  await click('I have checked this practice');await click('Use');await expect(page.getByRole('link',{name:'Create a class and return to this activity'})).toBeVisible();
  if(index===0){const url=page.url();await action('reopen saved source',()=>page.goto(url));await expect(page.getByLabel('Activity name',{exact:true})).toHaveValue('Bakery vocabulary');assert.equal(rows.size,2);await click('Try');await expect(page.getByRole('region',{name:'Activity preview'})).toContainText('Which word matches this meaning?');await expect(page.getByRole('button',{name:'I have checked this practice',exact:true})).toBeVisible();}
  if(index===4){await click('Prepare');await action('edit source title',()=>page.getByLabel('Activity name',{exact:true}).fill('Changed food lesson'));await click('Use');await expect(page.getByText('Build the latest content and check the practice you want to use in Try first.')).toBeVisible();assert.equal(await page.getByRole('link',{name:'Create a class and return to this activity'}).count(),0);}
  await page.waitForTimeout(1200); // Observe the product's one-second diagnostic flush before closing the context.
  result.storage=await page.evaluate(()=>Object.keys(localStorage));result.rowCount=rows.size;
  assert.deepEqual(result.storage.filter(key=>!key.startsWith('wke:app-diagnostics:')&&!key.startsWith('wke:beta-vocabulary:')),[], 'Preview must not create student progress/reward storage');
  assert.deepEqual(errors,[]);result.status='passed';
 }catch(error){result.status='failed';result.failure=error.message;result.visibleText=await page.locator('body').innerText().catch(()=>'');}
 finally{result.actions=actions;result.durationMs=Math.round(performance.now()-started);await page.screenshot({path:path.join(evidence,`${name}.png`),fullPage:true}).catch(()=>{});await context.tracing.stop({path:path.join(evidence,`${name}.trace.zip`)});await context.close();results.push(result);await fs.writeFile(path.join(evidence,'results.json'),JSON.stringify({fixtureOnly:true,realAccounts:0,realAssignments:0,concurrency:1,limits:{actions:80,sessionMs:90000},timing:'Scripted action execution and fixture request handler time; no LLM decision time or production app latency measured.',results},null,2));console.log(JSON.stringify({name,status:result.status,actions,durationMs:result.durationMs,failure:result.failure}));}
 }}finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
if(results.some(result=>result.status!=='passed'))process.exitCode=1;
