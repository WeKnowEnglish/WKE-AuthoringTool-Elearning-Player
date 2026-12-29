import { expect, test } from "@playwright/test";

test("signed-out teacher can find the training portal, study Module 1 and return on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/english-teaching-platform?utm_source=funnel_qa");
  await page.getByRole("link", { name: "Explore teacher training", exact: true }).click();
  await expect(page.getByRole("heading", { name: "How to teach ESL online", exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Coming soon", { exact: true })).toHaveCount(9);
  await expect(page.getByText("remaining modules are planned to be free for signed-in teachers", { exact: false })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://weknowenglish.online/teacher-training");
  await expect(page.getByRole("link", { name: "Start free Teacher Beta" })).toHaveAttribute("href", "/teacher/signup");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Start Module 1", exact: false }).click();
  await expect(page.getByRole("heading", { name: "What is ESL teaching?", exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://weknowenglish.online/teacher-training/what-is-esl-teaching");
  await expect(page.getByText("Portfolio assignment A01.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Practice check", exact: true })).toBeVisible();
  await expect(page.locator("details").filter({ hasText: "Reveal answer guide" })).not.toHaveAttribute("open", "");
  await page.getByText("Reveal answer guide", { exact: true }).click();
  await expect(page.getByText("Skill in reading does not determine skill in speaking.", { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Back to all modules" }).click();
  await expect(page.getByRole("heading", { name: "How to teach ESL online", exact: true })).toBeVisible({ timeout: 30_000 });
});

test("teacher training is discoverable from the articles page and desktop layout", async ({ page }) => {
  await page.goto("/articles?utm_source=funnel_qa");
  await page.getByRole("link", { name: "Explore the Teacher Learning Portal", exact: false }).click();
  await expect(page.getByRole("heading", { name: "How to teach ESL online", exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("link", { name: "What is ESL teaching?", exact: false })).toBeVisible();
  const request = await page.request.get("/sitemap.xml");
  expect(request.ok()).toBe(true);
  const xml = await request.text();
  expect(xml).toContain("<loc>https://weknowenglish.online/teacher-training</loc>");
  expect(xml).toContain("<loc>https://weknowenglish.online/teacher-training/what-is-esl-teaching</loc>");
});
