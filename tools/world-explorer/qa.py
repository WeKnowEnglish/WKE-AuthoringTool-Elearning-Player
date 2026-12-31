"""Focused public route and interactive globe acceptance; no database or credentials."""
import json, os, sys, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[2]
cards=json.loads((base/'web/lib/world-explorer/country-chapters.json').read_text())
profiles=json.loads((base/'tools/world-explorer/profiles.json').read_text())
url=os.environ.get('WORLD_URL')
standalone=(base/'web/public/world-explorer-player/index.html').as_uri()
screens=Path(os.environ.get('WORLD_SCREEN_DIR','/tmp/world-explorer-wke-screens'))
screens.mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote','--renderer-process-limit=1'],headless=True)
 page=browser.new_page(viewport={'width':1440,'height':900})
 errors=[]; external=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:external.append(r.url) if r.url.startswith(('http://','https://')) and '127.0.0.1' not in r.url else None)
 if url:
  page.goto(url+'/world-explorer',wait_until='domcontentloaded'); page.locator('iframe').scroll_into_view_if_needed()
  assert page.locator('h1').count()==1
  assert page.locator('link[rel=canonical]').get_attribute('href')=='https://weknowenglish.online/world-explorer'
  page.locator('iframe').wait_for();frame=page.frame_locator('iframe');page.wait_for_function("document.querySelector('iframe').contentWindow.__worldExplorer?.state().drawCount>0")
  target=page.frames[1]
 else:
  page.goto(standalone);target=page;frame=page
 target.wait_for_function('window.__worldExplorer?.state().drawCount>0')
 assert target.evaluate('window.__worldExplorer.state().features')==177
 assert target.evaluate('window.__worldExplorer.state().pilots')==20
 assert 'notebook' not in target.content().lower()
 page.screenshot(path=screens/'world-desktop.png')
 state=lambda:target.evaluate('window.__worldExplorer.state()')
 globe=frame.locator('#world');g=globe.bounding_box()
 v=state()['view'];page.mouse.move(g['x']+g['width']*.50,g['y']+g['height']*.46);page.mouse.down();page.mouse.move(g['x']+g['width']*.50+70,g['y']+g['height']*.46+30,steps=5);page.mouse.up()
 assert state()['view']!=v
 frame.locator('#zoom-in').click();assert state()['zoom']>1
 frame.locator('#reset').click();assert state()['view']==[24,12]
 globe.focus();page.keyboard.press('ArrowRight');assert state()['view']!=[24,12]
 page.keyboard.press('Home');assert state()['view']==[24,12]
 checks=0
 for pid,name,*rest in profiles:
  frame.locator('#search').fill(name);frame.locator('#list button[data-id="'+pid+'"]').click();assert state()['selected']['id']==pid
  pt=target.evaluate('id=>window.__worldExplorer.pointFor(id)',pid)
  assert target.evaluate('([id,x,y])=>window.__worldExplorer.hasMapPoint(id,x,y)',[pid,*pt])
  xy=target.evaluate('pt=>window.__worldExplorer.project(...pt)',pt);g=globe.bounding_box()
  page.mouse.click(g['x']+xy[0],g['y']+xy[1]);assert state()['selected']['id']==pid
  frame.locator('#explore-country').click()
  if pid=='VNM':
   guide=frame.locator('#vietnam-guide');assert guide.is_visible()
   assert guide.locator('.v-bites button').count()==8
   for i in [0,1,2]:guide.locator('.v-question input').nth(i).check()
   guide.locator('.check-answer').click();assert 'Correct.' in guide.locator('.feedback').inner_text();checks+=1
   guide.locator('[data-bite="halong"]').first.click();page.screenshot(path=screens/'vietnam-heritage.png')
  else:
   guide=frame.locator('#country-guide');assert guide.is_visible()
   c=next(c for c in cards if c['iso2'].lower()==rest[-1])
   total=target.evaluate("""c=>{const guide=document.querySelector('#country-guide');const click=s=>guide.querySelector(s).click();for(const [i,ch] of c.chapters.entries()){click('.v-bites [data-bite="'+i+'"]');if(guide.querySelector('#chapter-title').textContent!==ch.title)throw Error('wrong chapter '+ch.title);for(const level of ['basic','explore','investigate']){click('[data-level="'+level+'"]');if(guide.querySelector('.chapter-reading').textContent!==ch.reading[level])throw Error('wrong reading '+ch.title)}if(ch.activity.type==='choice'){const options=guide.querySelectorAll('.v-question input');options[(ch.activity.correctIndex+1)%options.length].click();click('[data-check]');if(!guide.querySelector('.feedback').textContent.includes('Try again.'))throw Error('wrong incorrect feedback');options[ch.activity.correctIndex].click();click('[data-check]');if(!guide.querySelector('.feedback').textContent.includes('Correct.'))throw Error('wrong correct feedback')}else{click('[data-reveal]');if(guide.querySelector('.feedback').textContent!==ch.activity.feedback)throw Error('wrong guidance')}}return c.chapters.length}""",c)
   checks+=total
   assert guide.locator('#country-progress').inner_text()=='8 / 8 reviewed'
   if pid=='CAN':guide.locator('.v-bites [data-bite="0"]').click();page.screenshot(path=screens/'canada-profile.png')
  guide.locator('[data-back-globe]').first.click();assert frame.locator('#atlas').is_visible() and state()['selected']['id']==pid
  print('Passed',pid,flush=True)
 for mode,count in [('continents',7),('oceans',5)]:
  frame.locator('[data-mode="'+mode+'"]').click();frame.locator('#show-directory').click();assert frame.locator('#list button').count()==count
  frame.locator('#show-directory').click()
 assert not errors,errors
 for width in (320,390):
  mobile=browser.new_page(viewport={'width':width,'height':844},is_mobile=True,has_touch=True)
  mobile.goto((url+'/world-explorer') if url else standalone)
  if url:
   mobile.locator('iframe').scroll_into_view_if_needed(); mf=mobile.frame_locator('iframe'); mt=mobile.frames[1]
  else: mf=mobile;mt=mobile
  mt.wait_for_function('window.__worldExplorer?.state().drawCount>0')
  assert mt.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  ms=mt.evaluate('window.__worldExplorer.state().view');mgl=mf.locator('#world').bounding_box()
  cd=mobile.context.new_cdp_session(mobile)
  x=mgl['x']+mgl['width']/2;y=mgl['y']+mgl['height']*.48
  cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});mobile.wait_for_timeout(100)
  cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+45,'y':y+10}]});mobile.wait_for_timeout(80)
  cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});mobile.wait_for_timeout(250)
  assert mt.evaluate('window.__worldExplorer.state().view')!=ms
  mobile.screenshot(path=screens/f'world-mobile-{width}.png')
  def tap(sel):
   a=mf.locator(sel);a.scroll_into_view_if_needed();g=a.bounding_box();x=g['x']+g['width']/2;y=g['y']+g['height']/2
   cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});mobile.wait_for_timeout(80)
   cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});mobile.wait_for_timeout(250)
  mf.locator('#search').fill('Japan');mobile.wait_for_timeout(200);tap('#list button[data-id=JPN]')
  mt.wait_for_function("window.__worldExplorer.state().selected?.id==='JPN'")
  tap('#explore-country');assert mf.locator('#country-guide').is_visible()
  cd.detach()
  assert mt.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  mobile.screenshot(path=screens/f'japan-mobile-{width}.png')
  mobile.close()
 if url:
  # Real route, canonical, one H1, static fallback, link into selected guide.
  import re
  for pid,name,*rest in profiles:
   slug=re.sub('[^a-z0-9]+','-',name.lower());path='/world-explorer/country/'+slug
   response=page.goto(url+path,wait_until='domcontentloaded');assert response.status==200,(path,response.status)
   assert page.locator('h1').count()==1 and page.locator('h1').inner_text()=='Explore '+name
   assert page.locator('link[rel=canonical]').get_attribute('href')=='https://weknowenglish.online'+path
   assert page.locator('#country-reading + p + div details').count()==8
   assert page.locator('iframe').get_attribute('src').endswith('country='+pid)
   print('✓ Route',path,flush=True)
  assert page.goto(url+'/world-explorer/country/not-a-country').status==404
  response=page.request.get(url+'/sitemap.xml');assert '/world-explorer/country/japan' in response.text()
  response=page.request.get(url+'/resources');assert 'href="/world-explorer"' in response.text()
  assert not errors,errors
 browser.close()
 print('Checked',checks,'generic/Vietnam activities. External requests:',external,'Errors:',errors,flush=True)
