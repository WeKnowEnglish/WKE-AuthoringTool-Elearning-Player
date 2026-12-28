// Synthetic workspace only. Start preview-teacher-workspace.mjs before running.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, ...(process.env.WKE_BROWSER_EXECUTABLE ? { executablePath: process.env.WKE_BROWSER_EXECUTABLE } : {}), args: ['--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const url = 'http://127.0.0.1:' + (process.env.PORT || 4319) + '/teacher/classes/synthetic-class?role=plus';
const modes = ['Light', 'Medium', 'Sepia', 'Dark'];
const tints = ['Green', 'Blue', 'Purple', 'Orange'];
const nav = page.getByRole('navigation', { name: 'Teacher workspace' });
const mode = page.getByRole('group', { name: 'Contrast mode' });
const tint = page.getByRole('group', { name: 'Accent tint' });
const settings = page.getByRole('button', { name: 'Settings', exact: true });
const colors = () => nav.evaluate(el => {
  const root = el.closest('[data-teacher-root]');
  const style = getComputedStyle(root);
  const link = el.querySelector('[data-active="true"]');
  const get = element => ({ background: getComputedStyle(element).backgroundColor, color: getComputedStyle(element).color });
  return { rail: get(el.closest("header")), active: get(link), bg: style.getPropertyValue('--teacher-bg').trim(), primary: style.getPropertyValue('--teacher-primary-btn').trim() };
});
const hexRGB = hex => 'rgb(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i+2), 16)).join(', ') + ')';
try {
  await page.goto(url);
  await settings.focus(); await settings.press('Enter');
  const rails = new Set(), backgrounds = new Set();
  for (const m of modes) {
    await mode.getByRole('button', { name: m, exact: true }).click();
    for (const t of tints) {
      await tint.getByRole('button', { name: t, exact: true }).click();
      await page.waitForFunction(({ m, t }) => {const s=JSON.parse(localStorage.getItem('wke.teacher.theme.v1'));return s.mode===m.toLowerCase() && s.tint===t.toLowerCase()}, {m,t});
      const c = await colors();
      assert.equal(c.active.background, hexRGB(c.primary), `${m}/${t}: active nav color`);
      rails.add(c.rail.background); backgrounds.add(c.bg);
    }
  }
  assert.equal(rails.size, 4); assert.equal(backgrounds.size, 4);
  await settings.focus(); await settings.press('Enter');
  await page.reload();
  await nav.waitFor();
  assert.equal((await colors()).primary, '#c2410c');
  assert.equal((await colors()).bg, '#020617');
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = page.getByRole('button',{name:'More resources tools'});
  await mobile.waitFor();
  await mobile.click();
  await nav.getByRole('link',{name:'My activities',exact:true}).waitFor();
  const bounds = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  assert.ok(bounds, 'Mobile navigation overflows');
  console.log('Shared navigation: 16 mode/tint combinations, reload persistence, mobile navigation passed.');
} finally { await browser.close(); }
