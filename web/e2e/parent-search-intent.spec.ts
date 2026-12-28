import { expect, test } from "@playwright/test";

for (const locale of ["en", "vi"] as const) {
  for (const width of [320, 390, 1440]) {
    test(`parent ${locale} landing and inquiry at ${width}px`, async ({ page }) => {
      const localized = locale === "vi";
      const path = localized ? "/vi/parents" : "/parents";
      const counterpart = localized ? "/parents" : "/vi/parents";
      const received: unknown[] = [];
      // Intercept the contact endpoint and all arrival signals: no DB write or real lead.
      await page.route("**/api/leads/contact", async route => {
        received.push(route.request().postDataJSON());
        await route.fulfill({ status: received.length === 1 ? 503 : 200, contentType: "application/json", body: JSON.stringify(received.length === 1 ? { ok: false } : { ok: true }) });
      });
      await page.route("**/api/traffic/**", route => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
      await page.setViewportSize({ width, height: 850 });
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
      await expect(page.locator("h1")).toHaveText(localized ? "Lớp tiếng Anh online cho trẻ em" : "Online English classes for kids.");
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://weknowenglish.online" + path);
      await expect(page.locator('link[rel="alternate"][hreflang="' + (localized ? "en" : "vi") + '"]')).toHaveAttribute("href", "https://weknowenglish.online" + counterpart);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.getByText(localized ? "Hỏi về lớp tiếng Anh online" : "Ask about English classes", { exact: true }).click();
      const form = page.locator('form[aria-label="' + (localized ? "Hỏi về lớp tiếng Anh online" : "Ask about English classes") + '"]');
      await form.locator('input[name="email"]').fill("parent-seo@example.test");
      const checkbox = form.locator('input[name="consent"]');
      await expect(checkbox).not.toBeChecked();
      await form.locator('button[type="submit"]').click();
      expect(received).toHaveLength(0);
      await checkbox.check();
      await form.locator('button[type="submit"]').click();
      await expect(form.getByRole("alert")).toBeVisible();
      await expect(form.locator('input[name="email"]')).toHaveValue("parent-seo@example.test");
      await form.locator('button[type="submit"]').click();
      await expect(form.getByRole("status")).toContainText(localized ? "Không có tài khoản nào được tạo." : "No account was created.");
      expect(received).toEqual(Array(2).fill({ email: "parent-seo@example.test", purpose: "parent_classes", placement: "families", consent: true, website: "" }));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.locator('a[href="' + counterpart + '"]').first().click();
      await expect(page).toHaveURL(new RegExp(counterpart + "$"));
    });
  }
}
