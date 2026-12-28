import { expect, test } from "@playwright/test";

test("homepage prompt appears automatically, dismisses without input and stays dismissed on return", async ({page, baseURL})=>{
  const origin=new URL(baseURL!).origin;
  await page.setViewportSize({width:390,height:844});
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.route("**/api/traffic/arrival",route=>route.fulfill({status:204}));
  await page.route("**/api/traffic/conversion",route=>route.fulfill({status:204}));
  let posts=0;
  await page.route("**/api/leads/contact",route=>{posts++;return route.fulfill({json:{ok:true}})});
  // Capture the actual timer boundary in the browser, not the navigation response.
  await page.addInitScript(()=>{
    const original=window.setTimeout.bind(window);
    window.setTimeout=((handler:TimerHandler,delay?:number,...args:unknown[])=>{
      if(delay===4000) document.documentElement.dataset.testPromptTimer=String(performance.now());
      return original(handler,delay,...args);
    }) as typeof window.setTimeout;
  });
  await page.goto("/?utm_source=marketing_qa",{waitUntil:"domcontentloaded"});
  const prompt=page.getByRole("complementary",{name:"Find your next step"});
  const signup=page.getByRole("link",{name:"Create a free teacher account"});
  await expect(signup).toBeVisible();
  await expect(page.getByRole("button",{name:"Get free resources"})).toHaveCount(0);
  await expect(prompt).toBeVisible({timeout:15000});
  const elapsed=await page.evaluate(()=>performance.now()-Number(document.documentElement.dataset.testPromptTimer));
  expect(elapsed).toBeGreaterThanOrEqual(3900);
  expect(posts).toBe(0);
  const dismiss=prompt.getByRole("button",{name:"Not now, dismiss interest prompt"});
  await dismiss.focus();
  await page.keyboard.press("Escape");
  await expect(prompt).toHaveCount(0);
  await page.getByRole("link",{name:/Students: start learning/}).click();
  await expect(page).toHaveURL(/\/students$/);
  await expect(page.getByRole("dialog",{name:"Find your next step."})).toHaveCount(0);
  await page.goto("/");
  await page.waitForTimeout(4400);
  await expect(prompt).toHaveCount(0);
  expect(posts).toBe(0);
});

test("user can bypass prompt via teacher signup, family and resource routes", async ({page,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.route("**/api/traffic/arrival",route=>route.fulfill({status:204}));
  await page.route("**/api/traffic/conversion",route=>route.fulfill({status:204}));
  await page.goto("/",{waitUntil:"domcontentloaded"});
  // Non-modal prompt can be present without preventing navigation by the teacher CTA.
  await expect(page.getByRole("complementary",{name:"Find your next step"})).toBeVisible({timeout:15000});
  await page.getByRole("link",{name:"Create a free teacher account"}).click();
  await expect(page).toHaveURL(/\/login\?portal=teacher&mode=signup/);
  await expect(page.getByRole("dialog",{name:"Find your next step."})).toHaveCount(0);
  await page.goto("/parents");
  await expect(page.getByRole("heading",{level:1})).toHaveText("Online English classes for kids.");
  await expect(page.getByRole("complementary",{name:"Find your next step"})).toHaveCount(0);
  await page.goto("/resources");
  await expect(page.getByRole("complementary",{name:"Find your next step"})).toHaveCount(0);
});

test("expanded modal traps keyboard focus and Escape returns focus without submission", async ({page,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.route("**/api/traffic/arrival",route=>route.fulfill({status:204}));
  await page.route("**/api/traffic/conversion",route=>route.fulfill({status:204}));
  let posts=0;await page.route("**/api/leads/contact",route=>{posts++;return route.fulfill({json:{ok:true}})});
  await page.goto("/",{waitUntil:"domcontentloaded"});
  const signup=page.getByRole("link",{name:"Create a free teacher account"});await signup.focus();
  const prompt=page.getByRole("complementary",{name:"Find your next step"});
  await prompt.getByRole("button",{name:"Learn English"}).click();
  const modal=page.getByRole("dialog",{name:"Find your next step."});
  const close=modal.getByRole("button",{name:"Not now, close contact form"});
  await expect(close).toBeFocused();
  await expect(modal.getByRole("radio",{name:"Learn English"})).toBeChecked();
  await expect(modal.getByLabel("Your email address")).toHaveValue("");
  // Native modal makes the rest of the document inert. Direct focus attempts
  // outside it cannot move the keyboard focus into the underlying page.
  await signup.evaluate(el=>(el as HTMLElement).focus());
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  expect(await modal.evaluate(el=>el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(signup).toBeFocused();
  await expect(prompt).toHaveCount(0);
  expect(posts).toBe(0);
});
