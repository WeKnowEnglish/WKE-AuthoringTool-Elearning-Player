// Actual local synthetic teacher shell/theme menu; no hosted accounts or writes.
// Start preview-teacher-workspace.mjs first. PORT and WKE_BROWSER_EXECUTABLE
// can select the local fixture and installed Chromium/Edge.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.WKE_BROWSER_EXECUTABLE?{executablePath:process.env.WKE_BROWSER_EXECUTABLE}:{}),args:['--disable-gpu']});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage(), errors=[];
page.on('pageerror',error=>errors.push(error.message));
const base='http://127.0.0.1:'+(process.env.PORT||4319)+'/teacher/classes/synthetic-class';
const hub=page.locator('[data-class-hub]');
const button=name=>hub.getByRole('button',{name,exact:true});
const link=name=>hub.getByRole('link',{name,exact:true});
const modes=['Light','Medium','Sepia','Dark'], tints=['Green','Blue','Purple','Orange'];
const metrics=[];
async function open(query='role=plus&state=early', width=1440){
  await page.setViewportSize({width,height:width<700?850:900});
  await page.goto(base+'?'+query);
  await hub.getByRole('heading',{name:'English Explorers',exact:true}).waitFor();
}
async function chooseTheme(mode,tint){
  const settings=page.getByRole('button',{name:'Settings',exact:true});
  const contrast=page.getByRole('group',{name:'Contrast mode'});
  if(!await contrast.isVisible()) await settings.hover();
  await contrast.waitFor({state:'visible',timeout:8000});
  await contrast.getByRole('button',{name:mode,exact:true}).click();
  const accent=page.getByRole('group',{name:'Accent tint'});
  await accent.getByRole('button',{name:tint,exact:true}).click();
  assert.equal(await contrast.getByRole('button',{name:mode,exact:true}).getAttribute('data-active'),'true');
  assert.equal(await accent.getByRole('button',{name:tint,exact:true}).getAttribute('data-active'),'true');
  await page.keyboard.press('Escape');
  await contrast.waitFor({state:'hidden'});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('wke.teacher.theme.v1')));
  assert.deepEqual(saved,{mode:mode.toLowerCase(),tint:tint.toLowerCase()});
}
// Resolve browser CSS colors including color-mix/OKLCH through a one-pixel
// canvas and compose transparent layers before WCAG text contrast analysis.
async function colors(element){
  await element.waitFor({state:'visible'});
  return element.evaluate(node=>{
    const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const rgb=value=>{
      ctx.clearRect(0,0,1,1);ctx.fillStyle='rgba(0,0,0,0)';ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
      return Array.from(ctx.getImageData(0,0,1,1).data);
    };
    const composite=(front,back)=>front.slice(0,3).map((value,i)=>Math.round((value*front[3]+back[i]*(255-front[3]))/255)).concat(255);
    const chain=[];for(let e=node;e;e=e.parentElement)chain.push(rgb(getComputedStyle(e).backgroundColor));
    const background=chain.reduceRight((back,front)=>composite(front,back),[255,255,255,255]);
    const style=getComputedStyle(node), foreground=composite(rgb(style.color),background);
    const root=getComputedStyle(node.closest('[data-teacher-root]'));
    const token=name=>rgb(root.getPropertyValue(name).trim()).slice(0,3);
    return {fg:foreground.slice(0,3),bg:background.slice(0,3),solid:rgb(style.backgroundColor).slice(0,3),
      primary:token('--teacher-primary-btn'),primaryFg:token('--teacher-primary-btn-fg'),input:token('--teacher-input'),elevated:token('--teacher-elevated'),
      base:token('--teacher-bg'),warning:token('--teacher-warn-bg'),error:token('--teacher-error-bg')};
  });
}
const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
async function contrast(element,label,modeTint){
  const {fg,bg,...tokens}=await colors(element), l1=lum(fg),l2=lum(bg),ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
  metrics.push({modeTint,label,ratio:Math.round(ratio*100)/100});
  assert.ok(ratio>=4.5,`${modeTint} ${label}: ratio ${ratio.toFixed(2)} foreground ${fg} background ${bg}`);
  return {fg,bg,...tokens};
}
async function noOverflow(){
  const {w,s}=await page.evaluate(()=>({w:window.innerWidth,s:document.documentElement.scrollWidth}));
  assert.ok(s<=w+1,`body overflow ${s} > ${w}`);
}
async function primary(element,label,modeTint){
  const c=await contrast(element,label,modeTint);assert.deepEqual(c.solid,c.primary);assert.deepEqual(c.fg,c.primaryFg);return c;
}
const summarize=new Set();
try{
  await open();
  const tile=link('Lessons'), start=button('Start class for students'), prepare=button('Prepare room');
  for(const mode of modes){
    const tileSurfaces=new Set();
    for(const tint of tints){
      const key=mode+' '+tint;
      await chooseTheme(mode,tint);
      await primary(start,'launch primary',key);
      await contrast(prepare,'launch secondary',key);
      await contrast(hub.getByRole('heading',{name:'English Explorers'}),'class heading',key);
      await contrast(hub.getByRole('heading',{name:'Ready to teach?'}),'hero heading',key);
      await contrast(hub.getByRole('button',{name:/Copy join link for class code/}),'invite',key);
      await contrast(link('Class updates'),'updates link',key);
      await contrast(link('Schedule a class'),'schedule link',key);
      const c=await contrast(tile,'Plan tile',key);tileSurfaces.add(c.bg.join(','));
      const select=await contrast(hub.getByLabel("Today's lesson (optional)"),'lesson picker',key);assert.deepEqual(select.solid,select.input);
      await contrast(hub.locator('[data-state="default"]'),'scheduled status',key);summarize.add(select.base.join(','));
      await noOverflow();
      if((mode==='Dark'&&tint==='Orange')||(mode==='Light'&&tint==='Blue')||(mode==='Sepia'&&tint==='Green')||(mode==='Medium'&&tint==='Purple')){
        await page.screenshot({path:`../output/teacher-workspace-qa/class-hub-theme-${mode.toLowerCase()}-${tint.toLowerCase()}.png`,fullPage:true});
      }
    }
    assert.equal(tileSurfaces.size,4,`all chosen tints should visibly change ${mode} tiles`);
  }
  assert.equal(summarize.size,4);
  console.log('All 16 mode/tint combinations: visible tint changes, four mode surfaces, text contrast ≥ 4.5:1');

  await chooseTheme('Dark','Purple');
  await link('Lessons').click();
  await primary(button('New lesson'),'subview new lesson','Dark Purple');
  const ready=hub.locator('[data-class-state="success"]').first();
  const readyColors=await contrast(ready,'Ready badge','Dark Purple');
  await chooseTheme('Dark','Blue');
  assert.deepEqual((await colors(ready)).bg,readyColors.bg,'success badge independent of tint');
  await primary(button('New lesson'),'subview new lesson','Dark Blue');
  await page.reload();
  await primary(button('New lesson'),'reloaded lesson action','Dark Blue');
  await link('Back').click();await primary(start,'back to hub','Dark Blue');
  const options=hub.locator('summary[aria-label="Class options"]');
  await options.click();const optionsPanel=hub.locator('summary[aria-label="Class options"] + div');
  const panel=await colors(optionsPanel);assert.deepEqual(panel.solid,panel.elevated);
  await contrast(link('Student classroom settings'),'options link','Dark Blue');
  await button('Rename').click();
  const rename=hub.getByRole('dialog',{name:'Rename class'});
  await contrast(rename.getByRole('heading',{name:'Rename class'}),'rename heading','Dark Blue');
  await primary(rename.getByRole('button',{name:'Save name'}),'rename primary','Dark Blue');
  await rename.getByRole('button',{name:'Cancel'}).click();
  await options.click();

  await link('Homework').click();await primary(button('New homework'),'new homework','Dark Blue');
  await button('Roster').click();const roster=hub.getByRole('region',{name:'Class roster'});
  const remove=roster.getByRole('button',{name:'Remove',exact:true}).first();
  await contrast(remove,'danger text','Dark Blue');
  await contrast(roster.getByRole('link',{name:'View progress'}).first(),'roster progress link','Dark Blue');
  await button('Homework').click();
  await hub.getByRole('button',{name:/^Practice at the market/}).click();
  const input=await contrast(hub.getByRole('textbox',{name:'Title',exact:true}),'homework input','Dark Blue');assert.deepEqual(input.solid,input.input);
  await button('Roster').click();await button('Homework').click();
  await hub.getByRole('textbox',{name:'Title',exact:true}).waitFor();
  for(let step=0;step<5;step++)if(await link('Back').count())await link('Back').click();
  await link('Lessons').waitFor();
  await page.screenshot({path:'../output/teacher-workspace-qa/class-hub-theme-dark-blue.png',fullPage:true});
  console.log('Theme selection and inputs/primary controls persist through subviews, options and reload');

  await open('role=plus&state=prep');await button('Resume preparation').waitFor();
  const prep=await contrast(hub.locator('[data-state="warning"]'),'teacher-only prep badge','Dark Blue');
  assert.deepEqual(prep.solid,prep.warning);
  await chooseTheme('Dark','Orange');
  assert.deepEqual((await colors(hub.locator('[data-state="warning"]'))).solid,prep.solid);
  await open('role=plus&state=error');await button('Retry status').waitFor();
  const error=await contrast(hub.locator('[data-state="error"]'),'status error','Dark Orange');
  assert.deepEqual(error.solid,error.error);
  await open('role=plus&state=live');await button('Resume class').waitFor();
  const success=await contrast(hub.locator('[data-state="success"]'),'live badge','Dark Orange');
  await chooseTheme('Dark','Green');
  assert.deepEqual((await colors(hub.locator('[data-state="success"]'))).solid,success.solid);
  console.log('Success, warning and error states do not follow the brand tint');

  for(const role of ['beta','light','plus','admin']){
    for(const width of [390,320]){
      await open('role='+role,width);await noOverflow();
      if(role==='beta'){await primary(button('Start or resume class'),'beta class launch','Dark Green');assert.equal(await link('Schedule').count(),0);}
      if(role==='light')assert.equal(await hub.getByText('Ready to teach?',{exact:true}).count(),0);
      if(role==='plus'||role==='admin')await primary(button('Start unscheduled class'),'phone launch','Dark Green');
      await link('Roster').click();await noOverflow();await button('Homework').click();await noOverflow();
    }
  }
  await open('role=plus&state=none',390);await chooseTheme('Sepia','Orange');
  await button('Start unscheduled class').click();
  const dialog=hub.getByRole('alertdialog');
  const d=await contrast(dialog.getByRole('heading',{name:'Start an unscheduled class?'}),'confirmation heading','Sepia Orange');
  assert.deepEqual(d.bg,d.elevated);await primary(dialog.getByRole('button',{name:'Start unscheduled class'}),'confirm action','Sepia Orange');
  await dialog.getByRole('button',{name:'Cancel'}).click();
  await noOverflow();await page.screenshot({path:'../output/teacher-workspace-qa/class-hub-theme-sepia-orange-phone.png',fullPage:true});
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('Mobile role controls, themed subviews and explicit confirmation passed');
  console.log(metrics.length+' contrast checks; minimum '+Math.min(...metrics.map(m=>m.ratio)).toFixed(2)+':1');
}catch(error){console.error(error);console.error((await page.locator('body').innerText()).slice(0,2400));console.error(errors);process.exitCode=1;}
finally{await browser.close();}
