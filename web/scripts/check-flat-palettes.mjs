/** Local synthetic actual-component verification. Start
 * preview-teacher-workspace.mjs (PORT 4457), preview-student-home.mjs
 * (PORT 4458), and preview-classroom-resources.mjs (PORT 4459).
 * No hosted accounts, records, tokens or API writes.
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
const teacherPort = process.env.WKE_THEME_TEACHER_PORT || "4457";
const studentPort = process.env.WKE_THEME_STUDENT_PORT || "4458";
const resourcePort = process.env.WKE_THEME_RESOURCE_PORT || "4459";
const out = path.resolve(import.meta.dirname, "../../output/flat-theme-qa");
await fs.mkdir(out, { recursive: true });
const paletteRows = [
  ["Chalk Blue", "chalk-blue", "#e8eef3", "#3c617e"],
  ["Sage", "muted-sage", "#e8f0e8", "#43654e"],
  ["Dusty Plum", "dusty-plum", "#f0eaf1", "#735775"],
  ["Warm Clay", "warm-clay", "#f3eae3", "#7d5445"],
  ["Slate", "slate", "#eceef0", "#4d5e6b"],
];
const modeBackground = { Medium: "#3f3f46", Sepia: "#f3e7d3", Dark: "#020617" };
const browser = await chromium.launch({ headless: true, ...(process.env.WKE_BROWSER_EXECUTABLE ? { executablePath: process.env.WKE_BROWSER_EXECUTABLE } : {}), args: ["--disable-gpu"] });
const context = await browser.newContext({ viewport: { width: 1360, height: 850 } });
// Fail closed if any fixture attempts an external request.
await context.route("**/*", route => route.request().url().startsWith("http://127.0.0.1:") ? route.continue() : route.abort());
const page = await context.newPage();
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));
const hubUrl = `http://127.0.0.1:${teacherPort}/teacher/classes/synthetic-class?role=plus&state=early`;
const deskUrl = `http://127.0.0.1:${teacherPort}/teacher?role=plus&state=early`;
const studentUrl = `http://127.0.0.1:${studentPort}/primary/learn/grade-4`;
const resourceUrl = `http://127.0.0.1:${resourcePort}/teacher/classroom-activities`;
const modeGroup = page.getByRole("group", { name: "Contrast mode" });
const classicGroup = page.getByRole("group", { name: "Accent tint" });
const flatGroup = page.getByRole("group", { name: "Flat palettes" });
const settings = page.getByRole("button", { name: "Settings", exact: true });
const rgb = (hex) => "rgb(" + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(", ") + ")";
const cssValue = (varName) => page.locator("[data-teacher-root]").evaluate((el, name) => getComputedStyle(el).getPropertyValue(name).trim(), varName);
const teacherRoot = page.locator("[data-teacher-root]");
const contrastResults = [];
async function checkContrast(locator, name) {
  locator = locator.filter({ visible: true }).first();
  if (!(await locator.isVisible())) return;
  const pair = await locator.evaluate(el => {
    const canvas = document.createElement("canvas"); canvas.width = 1; canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const rgba = value => {
      ctx.clearRect(0,0,1,1); ctx.fillStyle = "transparent"; ctx.fillStyle = value; ctx.fillRect(0,0,1,1);
      return [...ctx.getImageData(0,0,1,1).data];
    };
    const composite = (front, back) => front.slice(0,3).map((v,i)=>Math.round((v*front[3]+back[i]*(255-front[3]))/255)).concat(255);
    const layers = [];
    for(let node=el;node;node=node.parentElement) layers.push(rgba(getComputedStyle(node).backgroundColor));
    const back = layers.reduceRight((b,f)=>composite(f,b),[255,255,255,255]);
    return { bg:back.slice(0,3), fg:composite(rgba(getComputedStyle(el).color),back).slice(0,3) };
  });
  const lum = rgb => rgb.map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
  const fg=lum(pair.fg),bg=lum(pair.bg), ratio=(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
  assert.ok(ratio>=4.5, `${name}: contrast ${ratio.toFixed(2)}`);
  contrastResults.push(ratio);
}

async function openSettings() {
  if (!(await flatGroup.isVisible())) {
    await settings.focus();
    await settings.press("Enter");
    await flatGroup.waitFor({ state: "visible" });
  }
}
async function hideSettings() {
  await page.keyboard.press("Escape");
  await flatGroup.waitFor({ state: "hidden" });
}
async function choose(mode, palette) {
  await openSettings();
  await modeGroup.getByRole("button", { name: mode, exact: true }).click();
  await flatGroup.getByRole("button", { name: palette[0], exact: true }).click();
  assert.equal(await flatGroup.getByRole("button", { name: palette[0], exact: true }).getAttribute("aria-pressed"), "true");
  await checkContrast(flatGroup.getByRole("button", { name: palette[0], exact: true }), `${mode}/${palette[0]} selected option`);
  await page.waitForFunction(({ id, mode }) => JSON.parse(localStorage.getItem("wke.teacher.theme.v1"))?.tint === id && JSON.parse(localStorage.getItem("wke.teacher.theme.v1"))?.mode === mode, { id: palette[1], mode: mode.toLowerCase() });
}
async function noOverflow() {
  const { width, doc, body } = await page.evaluate(() => ({ width: innerWidth, doc: document.documentElement.scrollWidth, body: document.body.scrollWidth }));
  assert.ok(doc <= width + 1 && body <= width + 1, `overflow: ${doc}/${body} > ${width}`);
}
async function checkTeacher(mode, palette) {
  const expectedPage = mode === "Light" ? palette[2] : modeBackground[mode];
  assert.equal(await cssValue("--teacher-bg"), expectedPage);
  assert.equal(await cssValue("--teacher-primary-btn"), palette[3]);
  assert.equal(await teacherRoot.evaluate(el => getComputedStyle(el).backgroundColor), rgb(expectedPage));
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), rgb(expectedPage));
  const start = page.getByRole("button", { name: "Start class for students", exact: true });
  if (await start.isVisible()) {
    assert.equal(await start.evaluate(el => getComputedStyle(el).backgroundColor), rgb(palette[3]));
    assert.equal(await start.evaluate(el => getComputedStyle(el).color), "rgb(255, 255, 255)");
    assert.equal(await start.evaluate(el => getComputedStyle(el).backgroundImage), "none");
  }
  assert.equal(await teacherRoot.evaluate(el => getComputedStyle(el).backgroundImage), "none");
  for(const [loc,label] of [[start,"primary action"],[page.getByRole("button",{name:"Prepare room",exact:true}),"secondary action"],
    [page.getByRole("heading",{name:"English Explorers",exact:true}),"class heading"],
    [page.getByRole("heading",{name:"Ready to teach?",exact:true}),"hero heading"],
    [page.getByRole("link",{name:"Lessons",exact:true}),"lessons tile"],
    [page.getByText("Class scheduled",{exact:true}),"scheduled status"]]) {
    await checkContrast(loc,`${mode}/${palette[0]} ${label}`);
  }
  await noOverflow();
}
try {
  if (!process.argv.includes("--student-only") && !process.argv.includes("--resources-only")) {
    await page.goto(hubUrl);
    await page.getByRole("heading", { name: "English Explorers", exact: true }).waitFor();
    await openSettings();
    assert.equal(await classicGroup.getByRole("button").count(), 4);
    assert.equal(await flatGroup.getByRole("button").count(), 5);
    assert.equal(await modeGroup.getByRole("button").count(), 4);
    for (const mode of ["Light", "Medium", "Sepia", "Dark"]) {
      for (const palette of paletteRows) {
        await choose(mode, palette); await hideSettings(); await checkTeacher(mode, palette);
        if (mode === "Light") await page.screenshot({ path: path.join(out, `teacher-${palette[1]}.png`), animations: "disabled" });
      }
    }
    await choose("Light", paletteRows[0]);
    await page.getByRole("button", { name: "Save current" }).click();
    await page.getByRole("textbox", { name: "Preset name" }).fill("My chalk");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await choose("Dark", paletteRows[2]);
    await page.getByRole("button", { name: "My chalk", exact: true }).click();
    await hideSettings();
    await checkTeacher("Light", paletteRows[0]);
    await page.reload(); await page.getByRole("heading", { name: "English Explorers", exact: true }).waitFor();
    await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-teacher-root]")).getPropertyValue("--teacher-bg").trim() === "#e8eef3");
    await checkTeacher("Light", paletteRows[0]);
    await page.goto(deskUrl);
    await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-teacher-root]")).getPropertyValue("--teacher-bg").trim() === "#e8eef3");
    await checkTeacher("Light", paletteRows[0]);
    await page.goto(hubUrl);
    await page.getByRole("heading", { name: "English Explorers", exact: true }).waitFor();
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const palette of paletteRows) {
        await choose("Light", palette);
        const groupBounds = await flatGroup.boundingBox();
        assert.ok(groupBounds.x >= 0 && groupBounds.x + groupBounds.width <= width + 1, "palette menu fits phone");
        assert.ok(groupBounds.y >= 0 && groupBounds.y + groupBounds.height <= 844, "palette menu visible on phone");
        await hideSettings(); await checkTeacher("Light", palette);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await choose("Light", paletteRows[0]);
    await page.screenshot({ path: path.join(out, "teacher-mobile-settings.png"), animations: "disabled" });
    await page.getByRole("button", { name: "Delete preset My chalk" }).click();
    assert.equal(await page.getByRole("button", { name: "My chalk", exact: true }).count(), 0);
    await classicGroup.getByRole("button", { name: "Purple", exact: true }).click();
    assert.equal(await classicGroup.getByRole("button", { name: "Purple", exact: true }).getAttribute("aria-pressed"), "true");
    await hideSettings();
    assert.equal(await cssValue("--teacher-bg"), "#faf8f5");
    await page.reload();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("wke.teacher.theme.v1")).tint === "purple");
    assert.equal(await cssValue("--teacher-primary-btn"), "#7e22ce");
    console.log("Teacher: 20 desktop combinations, ten mobile selections, named preset apply/delete, reload and navigation, classic restore passed.");
    console.log(`Rendered teacher text contrast: ${contrastResults.length} checks, minimum ${Math.min(...contrastResults).toFixed(2)}:1.`);
    const tiles = [];
    const width = 1000, height = 625, gutter = 25, caption = 42;
    for (let i=0; i<paletteRows.length; i++) {
      const row = paletteRows[i], left = gutter + (i % 2) * (width + gutter), top = gutter + Math.floor(i/2) * (height + caption + gutter);
      const screenshot = await sharp(path.join(out, `teacher-${row[1]}.png`)).resize(width, height, { fit:"contain", background: "#ffffff" }).png().toBuffer();
      const title = Buffer.from(`<svg width="${width}" height="${caption}"><rect width="${width}" height="${caption}" fill="#ffffff"/><rect x="12" y="10" width="22" height="22" rx="4" fill="${row[3]}"/><text x="46" y="27" font-family="Arial" font-size="20" font-weight="bold" fill="#26323c">${row[0]} | actual teacher class hub (synthetic data)</text></svg>`);
      tiles.push({ input: title, top, left }, { input:screenshot, top:top + caption, left });
    }
    const mobile = await sharp(path.join(out,"teacher-mobile-settings.png")).resize(288,625,{fit:"contain",background:"#ffffff"}).png().toBuffer();
    const lastLeft=gutter + width + gutter, lastTop=gutter+2*(height+caption+gutter);
    const mobileLabel=Buffer.from(`<svg width="${width}" height="${caption}"><rect width="${width}" height="${caption}" fill="#ffffff"/><text x="12" y="27" font-family="Arial" font-size="20" font-weight="bold" fill="#26323c">Chalk Blue | mobile Settings selector</text></svg>`);
    tiles.push({input:mobileLabel,top:lastTop,left:lastLeft},{input:mobile,top:lastTop+caption,left:lastLeft+Math.round((width-288)/2)});
    await sharp({create:{width:2*width+3*gutter,height:3*(height+caption)+4*gutter,channels:3,background:"#e9edf0"}}).composite(tiles).png().toFile(path.join(out,"teacher-flat-palettes-contact-sheet.png"));
  }
  if (process.argv.includes("--student-only")) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(studentUrl);
    const shell = page.locator("[data-student-shell]");
    const backgrounds = page.getByRole("group", { name: "Page background" });
    await backgrounds.waitFor();
    assert.equal(await backgrounds.getByRole("button").count(), 8);
    for (const width of [390,320]) {
      await page.setViewportSize({width,height:844});
      for (const palette of paletteRows) {
        const option = backgrounds.getByRole("button", { name: palette[0]+" background", exact:true });
        await option.click();
        assert.equal(await option.getAttribute("aria-pressed"),"true");
        assert.equal(await shell.evaluate(el=>getComputedStyle(el).backgroundColor),rgb(palette[2]));
        assert.equal(await page.evaluate(()=>localStorage.getItem("student-chrome-bg")),palette[1]);
        await noOverflow();
      }
    }
    await page.reload(); await backgrounds.getByRole("button", {name:"Slate background",exact:true}).waitFor();
    await page.waitForFunction(()=>document.querySelector("[data-student-shell]")?.style.backgroundColor==="rgb(236, 238, 240)");
    assert.equal(await backgrounds.getByRole("button", {name:"Slate background",exact:true}).getAttribute("aria-pressed"),"true");
    await backgrounds.getByRole("button", {name:"Soft sage background",exact:true}).click();
    assert.equal(await shell.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(244, 248, 245)");
    await noOverflow();
    await page.goto(`http://127.0.0.1:${studentPort}/secondary`);
    await page.getByRole("heading", {name:"Hi, Alex!",exact:true}).waitFor();
    assert.equal(await backgrounds.count(),0);
    await noOverflow();
    console.log("Primary: eight options, ten phone selections, reload and classic restore passed; Secondary unchanged.");
  }
  if (process.argv.includes("--resources-only")) {
    await page.goto(resourceUrl);
    await page.getByRole("button",{name:"Theme settings",exact:true}).click();
    await flatGroup.waitFor();
    const chrome=page.locator("[data-presentation-chrome].presentation-workspace-shell");
    for(const palette of paletteRows) {
      await modeGroup.getByRole("button",{name:"Light",exact:true}).click();
      await flatGroup.getByRole("button",{name:palette[0],exact:true}).click();
      assert.equal(await chrome.evaluate(el=>getComputedStyle(el).backgroundColor),rgb(palette[2]));
      await noOverflow();
    }
    await page.reload();
    await page.waitForFunction(()=>getComputedStyle(document.querySelector("[data-presentation-chrome].presentation-workspace-shell")).backgroundColor==="rgb(236, 238, 240)");
    await page.getByRole("button",{name:"Presentation",exact:true}).click();
    await page.getByRole("textbox",{name:"Title",exact:true}).fill("Synthetic palette lesson");
    await page.getByRole("button",{name:"Create",exact:true}).click();
    const editor=page.locator("[data-presentation-chrome].presentation-editor");
    await editor.waitFor();
    const canvas=page.getByRole("application",{name:/Editable canvas for/});
    await canvas.waitFor();
    const canvasBefore=await canvas.evaluate(el=>({bg:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color}));
    await page.getByRole("button",{name:"Theme settings",exact:true}).click();
    await flatGroup.getByRole("button",{name:"Chalk Blue",exact:true}).click();
    assert.equal(await editor.evaluate(el=>getComputedStyle(el).backgroundColor),rgb("#e8eef3"));
    assert.deepEqual(await canvas.evaluate(el=>({bg:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color})),canvasBefore);
    console.log("Presentation library: five palette selection changes, reload, editor update, untouched slide color passed.");
  }
  assert.deepEqual(pageErrors,[]);
} finally {
  await browser.close();
}
