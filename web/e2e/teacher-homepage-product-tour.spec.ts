import { expect, test, type Page } from "@playwright/test";

async function isolate(page: Page, origin: string) {
  const conversionEvents: string[] = [];
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.route("**/api/traffic/arrival", route => route.fulfill({ status: 204 }));
  await page.route("**/api/traffic/conversion", route => {
    const payload = route.request().postDataJSON();
    expect(Object.keys(payload)).toEqual(["event"]);
    conversionEvents.push(payload.event);
    return route.fulfill({ status: 204 });
  });
  return conversionEvents;
}

for (const width of [320, 390, 1440]) {
  test(`homepage offers a stable teacher tour and separate family doors at ${width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const events = await isolate(page, new URL(baseURL!).origin);
    const assetRequests: string[] = [];
    page.on("request", request => {
      const pathname = new URL(request.url()).pathname;
      if (pathname.startsWith("/brand/product-tour/")) assetRequests.push(pathname);
    });
    await page.goto("/?utm_source=marketing_qa");
    const heading = page.getByRole("heading", { level: 1 });
    const signup = page.getByRole("link", { name: "Create a free teacher account", exact: true });
    const region = page.getByRole("region", { name: "WeKnow English product tour" });
    const tabs = region.getByRole("tab");
    await expect(heading).toHaveText("An online ESL classroom built for teachers.");
    await expect(signup).toHaveAttribute("href", "/teacher/signup");
    await expect(region.getByText("Classroom demo · AI participants")).toBeVisible();
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
    await expect.poll(() => region.getByRole("img").evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const actualAsset = await region.getByRole("img").evaluate(img => (img as HTMLImageElement).currentSrc);
    expect(new URL(actualAsset).pathname).toBe(width < 640 ? "/brand/product-tour/classroom-mobile.webp" : "/brand/product-tour/classroom.webp");
    expect(assetRequests.every(path => path.includes("classroom"))).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    const initialPosition = await signup.boundingBox();
    const initialPageTop = await signup.evaluate(node => node.getBoundingClientRect().top + window.scrollY);
    const initialHeight = (await region.boundingBox())!.height;
    expect(initialPosition!.y + initialPosition!.height).toBeLessThan(844);

    await tabs.nth(0).focus();
    await tabs.nth(0).press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(region.getByText("Activity creation · example workspace")).toBeVisible();
    await expect.poll(() => region.getByRole("img").evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await tabs.nth(1).press("End");
    await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
    await expect(region.getByText("Homework review · fictional submissions")).toBeVisible();
    await expect.poll(() => region.getByRole("img").evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    // WebKit can report different subpixel floating-point rounding across frames.
    expect(Math.abs((await region.boundingBox())!.height - initialHeight)).toBeLessThan(1);
    // Keyboard focus can scroll the viewport on WebKit; the CTA's document
    // position must still remain fixed rather than move with the slide.
    const finalPageTop = await signup.evaluate(node => node.getBoundingClientRect().top + window.scrollY);
    expect(Math.abs(finalPageTop - initialPageTop)).toBeLessThan(1);
    expect((await page.locator("figure div[class*=aspect]").first().evaluate(node => getComputedStyle(node).animationName))).toBe("none");
    await region.getByRole("button", { name: "Next product view" }).click();
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
    await region.getByRole("button", { name: "Previous product view" }).click();
    await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true");
    await tabs.nth(0).click();
    await expect(region.getByText("Classroom demo · AI participants")).toBeVisible();

    await expect(page.getByRole("link", { name: "Explore free resources" })).toHaveAttribute("href", "/resources");
    await expect(page.getByRole("link", { name: /Students: start learning/ })).toHaveAttribute("href", "/students");
    await expect(page.getByRole("link", { name: /Parents: find English classes/ })).toHaveAttribute("href", "/parents");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect.poll(() => events.includes("landing_view")).toBe(true);

    // Navigate through the real links; no registration is submitted.
    await signup.click();
    await expect(page).toHaveURL(/\/login\?portal=teacher&mode=signup/, { timeout: 30_000 });
    await expect.poll(() => events.includes("signup_clicked")).toBe(true);
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("wke:marketing-events:v1"))).toContain('"teacher_signup_start"');
    const marketing = await page.evaluate(() => JSON.parse(sessionStorage.getItem("wke:marketing-events:v1") ?? "[]"));
    expect(marketing).toContainEqual(expect.objectContaining({ name: "teacher_signup_start", props: { cta: "homepage_beta", userRole: "teacher" } }));
  });

  test(`families can choose a student or parent path at ${width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 844 });
    await isolate(page, new URL(baseURL!).origin);
    await page.goto("/?utm_source=marketing_qa");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("An online ESL classroom built for teachers.");
    await page.getByRole("link", { name: /Parents: find English classes/ }).click();
    await expect(page).toHaveURL(/\/parents$/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Online English classes for kids.");
    const findTeacher = page.getByRole("link", { name: "Explore teachers and trial options" });
    await expect(findTeacher).toHaveAttribute("href", "/parents/teachers");
    const primaryFinder = page.locator("#find-class").getByRole("button", { name: "Find a class", exact: true });
    expect((await primaryFinder.boundingBox())!.y + (await primaryFinder.boundingBox())!.height).toBeLessThan(844);
    await expect(page.getByRole("link", { name: "Create a parent account" })).toHaveAttribute("href", "/parent/login");
    await expect(page.getByRole("link", { name: "Start learning", exact: true })).toHaveAttribute("href", "/students");
    await expect(page.getByRole("link", { name: "Parent portal sign in", exact: true }).first()).toHaveAttribute("href", "/parent/login");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://weknowenglish.online/parents");
    await expect(page.getByAltText("Brady Myers", { exact: true }).first()).toBeVisible();
    await expect(page.getByAltText("Ms. Thao", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Teacher profile coming soon", { exact: true })).toBeVisible();
    await expect(page.getByText("Classroom demo with AI-generated participants, not an actual lesson recording.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
