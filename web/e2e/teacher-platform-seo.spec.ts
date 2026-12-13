import { expect, test } from "@playwright/test";
for (const width of [320, 1440]) {
  test(`teachers can discover the full platform at ${width}px`, async ({ page, request, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.route("**/api/traffic/arrival", route => route.fulfill({ status: 204 }));
    await page.goto("/?view=homepage&utm_source=marketing_qa");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your English classroom, connected.");
    await expect(page.getByRole("heading", { name: "More of your teaching day, in one place" })).toBeVisible();
    await expect(page.getByRole("link", { name: "WeKnow English home" })).toBeVisible();
    const scenes = page.locator("img[data-homepage-scene]");
    await expect(scenes).toHaveCount(4);
    for (const scene of await scenes.all()) {
      await scene.scrollIntoViewIfNeeded();
      await expect.poll(() => scene.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    const features = page.locator("[data-homepage-features]");
    await expect(features.getByRole("link")).toHaveCount(6);
    expect((await features.boundingBox())!.height).toBeLessThan(width < 640 ? 500 : 300);
    const statistics = page.locator("[data-language-learning-statistics]");
    await expect(statistics.getByRole("heading", { name: "Language skills reach beyond the classroom" })).toBeVisible();
    for (const value of ["51%", "45%", "65%"]) await expect(statistics.getByText(value, { exact: true })).toBeVisible();
    await expect(statistics.getByRole("link")).toHaveCount(3);
    await expect(statistics).toContainText("EU respondents aged 15+ · 2023 survey");
    await expect(statistics).toContainText("EU adults aged 55–64 · 2022 data");
    await expect(statistics).toContainText("not worldwide estimates or results from WeKnow English");
    await expect(page.locator("[data-testimonial-samples]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `../.codex-build/homepage-ecosystem-${width}.png`, fullPage: true });
    await page.getByRole("link", { name: "See the complete English teaching workflow" }).click();
    await expect(page).toHaveURL(/\/english-teaching-platform$/, { timeout: 60_000 });
    await expect(page).toHaveTitle(/ESL Teaching Tools: Live Classes, Activities & Homework/);
    const nav = page.getByRole("navigation", { name: "English teaching tools" });
    await expect(nav.getByRole("link")).toHaveCount(6);
    for (const link of await nav.getByRole("link").all()) {
      const href = await link.getAttribute("href");
      await expect(page.locator(href!)).toHaveCount(1);
    }
    await nav.getByRole("link", { name: "Automatic classroom attendance" }).click();
    await expect(page.locator("#attendance")).toContainText("separate from the three-student Beta live room");
    await expect(page.locator("#beta-heading").locator("..")).toContainText("up to three students");
    await expect(page.getByRole("link", { name: /Start with Teacher Beta/ }).last()).toHaveAttribute("href", "/teacher/signup");
    await page.getByText("How many students can join a Teacher Beta live lesson?", { exact: true }).click();
    await expect(page.getByText("The Teacher Beta live room supports one teacher and up to three students.", { exact: false })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `../.codex-build/teacher-platform-${width}.png`, fullPage: true });
    const response = await request.get("/english-teaching-platform");
    expect(response.ok()).toBeTruthy();
    const html = await response.text();
    expect(html).toContain('rel="canonical" href="https://weknowenglish.online/english-teaching-platform"');
    expect(html).toContain('property="og:url" content="https://weknowenglish.online/english-teaching-platform"');
    const json = await page.locator('script[type="application/ld+json"]').first().textContent();
    const graph = JSON.parse(json!)["@graph"];
    expect(graph.some((node: { "@type": string }) => node["@type"] === "WebApplication")).toBeTruthy();
    expect(graph.find((node: { "@type": string }) => node["@type"] === "WebApplication").aggregateRating).toBeUndefined();
    expect(await (await request.get("/sitemap.xml")).text()).toContain("https://weknowenglish.online/english-teaching-platform");
  });
}
