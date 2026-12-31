"""Focused flag/language acceptance for the bundled player."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[2]
url=(base/'web/public/world-explorer-player/index.html').as_uri()
profiles=json.loads((base/'tools/world-explorer/profiles.json').read_text())
cultures=json.loads((base/'web/lib/world-explorer/country-culture.json').read_text())
screens=Path(os.environ.get('WORLD_SCREEN_DIR','/tmp/world-explorer-culture-screens'));screens.mkdir(exist_ok=True)
assert {p[-1] for p in profiles}==set(cultures) and len(cultures)==20
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote','--renderer-process-limit=1'],headless=True)
 pg=b.new_page(viewport={'width':1440,'height':900});errs=[];req=[]
 pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('request',lambda r:req.append(r.url) if r.url.startswith(('http://','https://')) else None)
 pg.goto(url);pg.wait_for_function('window.__worldExplorer?.state().drawCount>0')
 pg.locator('#show-directory').click();assert pg.locator('#list img.country-icon').count()==20
 assert pg.locator('#list img.country-icon').evaluate_all("(imgs)=>imgs.every(x=>x.complete&&x.naturalWidth>0&&x.alt.startsWith('Flag of '))")
 pg.screenshot(path=screens/'World Explorer - flags in country picker.png')
 for pid,name,*rest in profiles:
  code=rest[-1];c=cultures[code]
  pg.locator('#search').fill(name);pg.locator('#list button[data-id="'+pid+'"]').click()
  assert pg.locator('#profile img.country-icon').get_attribute('alt')=='Flag of '+name
  assert pg.locator('#profile img.country-icon').evaluate('(img)=>img.complete&&img.naturalWidth>0')
  if code=='jp': pg.screenshot(path=screens/'World Explorer - Japan selected with flag.png')
  pg.locator('#explore-country').click()
  guide=pg.locator('#vietnam-guide' if code=='vn' else '#country-guide')
  assert guide.locator('h1 img.country-icon').get_attribute('alt')=='Flag of '+name
  guide.locator('.v-bites [data-bite="'+('people' if code=='vn' else '4')+'"]').click()
  bite=guide.locator('.language-bite');assert bite.is_visible() and c['language'] in bite.inner_text()
  assert bite.locator('dt').all_inner_texts()==[x['text'] for x in c['phrases']]
  assert bite.locator('dd').all_inner_texts()==[x['meaning'] for x in c['phrases']]
  assert bite.locator('dt').evaluate_all("(els)=>els.every(e=>e.lang&&e.dir==='auto')")
  assert bite.locator('a').count()==len(c['sources'])
  assert guide.locator('.quiz-card').is_visible()  # old chapter activity preserved
  if code in ['vn','jp','sa','in','nz']: pg.screenshot(path=screens/f'World Explorer - {name} local language.png')
  guide.locator('[data-back-globe]').first.click();assert pg.locator('#atlas').is_visible()
  print('Passed flag/list/selected/guide/phrases',pid,flush=True)
 assert not errs and not req,(errs,req)
 for w in [320,390]:
  m=b.new_page(viewport={'width':w,'height':844},is_mobile=True,has_touch=True)
  m.goto(url);m.locator('#search').fill('Japan');m.wait_for_timeout(200);m.locator('#list button[data-id=JPN]').tap();m.locator('#explore-country').tap()
  m.locator('#country-guide .v-bites [data-bite="4"]').tap()
  assert m.locator('.language-bite').is_visible() and m.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  m.locator('.language-bite').scroll_into_view_if_needed();m.screenshot(path=screens/f'World Explorer - Japan language mobile {w}.png')
  print('Passed mobile touch and no overflow',w,flush=True);m.close()
 b.close();print('20 countries, 40 phrases, all offline. Browser errors:',errs,'network:',req,flush=True)
