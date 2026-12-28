// Run against local, synthetic fixture servers only:
// PORT=4503 node scripts/preview-teacher-workspace.mjs
// PORT=4504 node scripts/preview-classroom-resources.mjs --real-shell --full-controls
// node scripts/test-app-viewport.mjs
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const hub = "http://127.0.0.1:4503/teacher/classes/synthetic-class?role=beta";
const room = "http://127.0.0.1:4504/teacher/virtual-classroom/vcs_SYNTHETIC_REVIEW";
const bounds = el => { const r = el.getBoundingClientRect(); return [r.top, r.bottom, r.left, r.right] };
const viewport = async page => page.evaluate(() => {
  const root = document.querySelector("[data-wke-viewport]");
  const rect = root.getBoundingClientRect();
  return { width: rect.width, height: rect.height, x: rect.left, y: rect.top,
    innerWidth, innerHeight, bodyBackground: getComputedStyle(document.body).backgroundColor,
    rootBackground: getComputedStyle(root).backgroundColor, rootScroll: window.scrollY,
    overflow: getComputedStyle(document.body).overflowY };
});
const check = state => {
  assert.ok(Math.abs(state.height - state.innerHeight) <= 2, JSON.stringify(state));
  assert.ok(Math.abs(state.width - state.innerWidth) <= 2, JSON.stringify(state));
  assert.equal(state.overflow, "hidden");
  assert.ok(Math.abs(state.y) <= 1, JSON.stringify(state));
};
async function makePage(browser, width, height, mobile) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  await page.route("**/*", route => /^http:\/\/127\.0\.0\.1:450[34]\//.test(route.request().url()) ? route.continue() : route.abort());
  return page;
}
async function localScroll(page, selector, touchWebkit = false) {
  const area = page.locator(selector).first();
  const geometry = await area.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return { x: rect.left + Math.min(24, rect.width / 2), y: rect.top + Math.min(30, rect.height / 2),
      max: el.scrollHeight - el.clientHeight };
  });
  const start = await viewport(page);
  if (touchWebkit) await area.evaluate(el => el.scrollBy(0,1800));
  else { await page.mouse.move(geometry.x, geometry.y); await page.mouse.wheel(0, 1800); }
  await page.waitForTimeout(250);
  const scrolled = await area.evaluate(el => el.scrollTop);
  if (geometry.max > 3) assert.ok(scrolled > 0, "Inner scroller did not move");
  if (touchWebkit) await area.evaluate(el => el.scrollBy(0,1800));
  else await page.mouse.wheel(0, 1800);
  await page.waitForTimeout(200);
  const end = await viewport(page);
  check(end);
  assert.ok(Math.abs(end.rootScroll - start.rootScroll) <= 2, "Root scrolled instead of the inner surface");
}

for (const [name, engine] of [["webkit", webkit], ["chromium", chromium]]) {
  const browser = await engine.launch();
  try {
    for (const [width, height, mobile] of [[320,480,true],[390,650,true],[430,740,true],[667,375,true],[1440,900,false]]) {
      const page = await makePage(browser, width, height, mobile);
      await page.goto(hub); await page.waitForSelector('[data-wke-viewport="teacher"]');
      const initial = await viewport(page); check(initial);
      assert.equal(initial.bodyBackground, initial.rootBackground, "Teacher backdrop does not match visible theme");
      const scrollSelector = width < 900 ? "[data-teacher-workspace-scroll]" : "[data-teacher-content]";
      await localScroll(page,scrollSelector,name==="webkit"&&mobile);
      const homework = page.getByText("Homework",{exact:true}).first();
      await homework.scrollIntoViewIfNeeded();
      assert.ok(await homework.isVisible());
      const header = page.getByText("WeKnow English",{exact:true}).first();
      const headerRect = await header.boundingBox(); assert.ok(headerRect && headerRect.y >= 0 && headerRect.y < 80);
      if (width === 390) {
        await page.getByRole("button",{name:"Settings",exact:true}).click();
        for (const mode of ["Dark","Sepia","Light","Medium"]) {
          await page.getByRole("button",{name:mode,exact:true}).click();
          const state = await viewport(page); assert.equal(state.bodyBackground,state.rootBackground);
        }
      }
      await page.close();
      const cp = await makePage(browser,width,height,mobile);
      await cp.goto(room); await cp.waitForSelector('[data-wke-viewport="classroom"]');
      const classroomState = await viewport(cp); check(classroomState);
      assert.equal(classroomState.bodyBackground,"rgb(246, 242, 241)");
      if (width < 900) await localScroll(cp,'[data-wke-viewport="classroom"]',name==="webkit"&&mobile);
      const chat = cp.getByRole("button",{name:"Chat",exact:true}).last();
      await chat.scrollIntoViewIfNeeded(); await chat.click();
      assert.ok(await cp.getByText("Chat coming soon").isVisible());
      check(await viewport(cp));
      await cp.close();
      console.log(name,width,height,"hub and classroom passed");
    }
    // Remove the synthetic app and demonstrate the same CSS leaves regular
    // public documents scrollable. This is a local scope check, not a hosted test.
    const publicPage = await makePage(browser,390,650,true);
    await publicPage.goto(hub); await publicPage.waitForSelector('[data-wke-viewport="teacher"]');
    await publicPage.evaluate(() => { const marker=document.querySelector("[data-wke-viewport]"); marker.remove(); const long=document.createElement("main"); long.style.height="2400px"; document.body.append(long); });
    assert.notEqual(await publicPage.evaluate(()=>getComputedStyle(document.body).overflowY),"hidden");
    await publicPage.evaluate(()=>window.scrollTo(0,1000));
    assert.ok(await publicPage.evaluate(()=>window.scrollY)>100);
    await publicPage.close();
  } finally { await browser.close(); }
}
