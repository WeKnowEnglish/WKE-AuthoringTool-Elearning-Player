import { expect, test } from "@playwright/test";

for (const width of [320,390,1440]) {
  test(`sticky tab is unobtrusive, accessible and never auto-opens at ${width}px`, async ({page,baseURL})=>{
    const origin=new URL(baseURL!).origin;
    await page.setViewportSize({width,height:844});
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    await page.route("**/api/traffic/arrival",route=>route.fulfill({status:204}));
    await page.route("**/api/traffic/conversion",route=>route.fulfill({status:204}));
    let posts=0;await page.route("**/api/leads/contact",route=>{posts++;return route.fulfill({json:{ok:true}})});
    await page.addInitScript(()=>sessionStorage.setItem("wke:homepage-lead-prompt:v1","shown"));
    await page.goto("/?utm_source=marketing_qa",{waitUntil:"domcontentloaded"});
    const tab=page.getByRole("button",{name:"Get free resources & more"});
    const modal=page.getByRole("dialog",{name:"Find your next step."});
    await expect(tab).toBeVisible();await expect(tab).toBeEnabled();
    const signup=page.getByRole("link",{name:"Create a free teacher account"});
    await signup.focus();
    await page.waitForTimeout(4500);
    await expect(modal).toHaveCount(0);
    await expect(signup).toBeFocused();
    expect(posts).toBe(0);
    const initial=await tab.boundingBox();
    expect(initial!.height).toBeGreaterThanOrEqual(44);
    expect(initial!.height).toBeLessThan(90);
    expect(initial!.x).toBeGreaterThanOrEqual(0);
    expect(initial!.x+initial!.width).toBeLessThanOrEqual(width);
    expect(await tab.evaluate(el=>getComputedStyle(el).animationName)).toBe("none");
    await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"}));
    const bottom=await tab.boundingBox(),footer=await page.getByRole("contentinfo").boundingBox();
    expect(Math.abs(bottom!.y-initial!.y)).toBeLessThan(1);
    expect(footer!.y+footer!.height).toBeLessThanOrEqual(bottom!.y);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await tab.focus();await page.keyboard.press("Enter");
    await expect(modal).toBeVisible();await expect(tab).toHaveCount(0);
    const close=modal.getByRole("button",{name:"Not now, close contact form"});
    await expect(close).toBeFocused();
    await expect(modal.getByRole("radio")).toHaveCount(4);
    await expect(modal.getByLabel("Your email address")).toHaveValue("");
    await expect(modal.getByRole("checkbox")).not.toBeChecked();
    expect(await modal.locator("input[type=radio]:checked").count()).toBe(0);
    await signup.evaluate(el=>(el as HTMLElement).focus());await expect(close).toBeFocused();
    await page.keyboard.press("Tab");expect(await modal.evaluate(el=>el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);await expect(tab).toBeFocused();
    await tab.click();await expect(modal).toBeVisible();
    await close.click();await expect(tab).toBeVisible();await expect(tab).toBeFocused();
    await page.reload();await expect(tab).toBeVisible();await expect(modal).toHaveCount(0);
    expect(posts).toBe(0);
  });
}

test("teacher, student, parent and resource paths remain independent of sticky contact tab",async({page,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.route("**/api/traffic/arrival",route=>route.fulfill({status:204}));
  await page.route("**/api/traffic/conversion",route=>route.fulfill({status:204}));
  await page.goto("/",{waitUntil:"domcontentloaded"});
  const tab=page.getByRole("button",{name:"Get free resources & more"});
  await expect(tab).toBeVisible();
  await page.getByRole("link",{name:"Create a free teacher account"}).click();
  await expect(page).toHaveURL(/\/login\?portal=teacher&mode=signup/);
  await expect(tab).toHaveCount(0);
  for(const path of ["/students","/parents","/resources"]){
    await page.goto(path);await expect(tab).toHaveCount(0);
    await expect(page.getByRole("dialog",{name:"Find your next step."})).toHaveCount(0);
  }
  await page.goto("/");await expect(tab).toBeVisible();
});
