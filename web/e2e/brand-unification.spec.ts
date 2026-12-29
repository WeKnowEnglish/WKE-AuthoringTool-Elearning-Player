import { expect, test } from "@playwright/test";

// Verify canonical mark on public entry paths without any hosted authentication.
for (const width of [320, 390, 1440]) {
  test(`canonical WKE branding at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/*", async (route) => {
      if (new URL(route.request().url()).hostname === "127.0.0.1" && route.request().method() === "GET") await route.continue();
      else await route.abort();
    });
    for (const path of ["/?view=homepage", "/english-teaching-platform", "/resources", "/articles", "/parents", "/vi/parents", "/students", "/login?portal=teacher", "/parent/login"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const marks = page.locator('header [data-wke-brand="canonical"]:visible');
      await expect(marks.first(), path).toBeVisible();
      await expect(marks.first().locator("rect")).toHaveAttribute("fill", "#226784");
      await expect(marks.first().locator("text")).toHaveText("WKE");
      const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, width: window.innerWidth }));
      expect(dimensions.scroll, path).toBeLessThanOrEqual(dimensions.width + 1);
    }
  });
}
