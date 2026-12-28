import { expect, test } from "@playwright/test";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";

const packs = TEACHER_COMPANIONS;

test("each teaching pack exposes readable instruction and its own canonical", async ({ page, request, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Use only the in-process web server for this test.
  await page.route("**/*", (route) => new URL(route.request().url()).origin === baseURL
    ? route.continue() : route.abort());
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const xml = await sitemap.text();
  for (const pack of packs) {
    const path = `/resources/${pack.slug}`;
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(pack.seoTitle);
    await expect(page.getByText(`Model: ${pack.model}`, { exact: true })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://weknowenglish.online${path}`);
    expect(xml).toContain(`https://weknowenglish.online${path}`);
    const downloads = page.locator("#teacher-lesson-plans");
    await expect(downloads.getByRole("link", { name: /Unlock .* PowerPoint slides/ })).toHaveAttribute("href", "#mini-series-email");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
});

test("all nine imported quick checks offer retries, feedback and a teaching handoff", async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.route("**/*", route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  for (const pack of packs.filter(pack => pack.sample)) {
    const quiz = pack.sample!;
    await page.goto(`/resources/${pack.slug}?utm_source=marketing_qa`);
    const sample = page.getByRole("region", { name: quiz.title, exact: true });
    for (const question of quiz.questions) {
      await expect(sample.getByRole("heading", { level: 3 })).toHaveText(question.prompt!);
      const wrong = question.options.find(option => option !== question.answer)!;
      await sample.getByRole("button", { name: wrong, exact: true }).click();
      await expect(sample.getByRole("status")).toHaveText(question.retry!);
      await expect(sample.getByRole("button", { name: /Next question|Finish sample/ })).toHaveCount(0);
      await sample.getByRole("button", { name: question.answer, exact: true }).click();
      await expect(sample.getByRole("status")).toHaveText(question.feedback!);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await sample.getByRole("button", { name: /Next question|Finish sample/ }).click();
    }
    await expect(sample.getByRole("heading", { level: 3 })).toHaveText("Quick check complete");
    await expect(sample.getByRole("link", { name: quiz.lessonLabel })).toHaveAttribute("href", "#teacher-lesson-plans");
  }
});

test("the revised no-prep guide preserves its URL and jumps to real games", async ({ page }) => {
  await page.goto("/articles/no-prep-english-games");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("11 no-prep and low-prep English games for kids (ESL)");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://weknowenglish.online/articles/no-prep-english-games");
  const chooser = page.getByRole("navigation", { name: "Start with a no-prep ESL game" });
  await chooser.getByRole("link", { name: "Beginner speaking: 10 Questions" }).click();
  await expect(page).toHaveURL(/#game-2$/);
  await expect(page.locator("#game-2")).toBeVisible();
});
