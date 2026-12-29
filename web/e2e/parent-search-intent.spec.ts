import { expect, test } from "@playwright/test";
import { join } from "node:path";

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
      for (const name of ["Brady Myers", "Ms. Thao"]) {
        const portrait = page.getByAltText(name, { exact: true }).first();
        await expect(portrait).toBeVisible();
        await expect.poll(() => portrait.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      }
      await expect(page.locator('a[href="#find-class"]')).toBeVisible({ visible: width < 1024 });
      const finder = page.locator("#find-class");
      await expect(finder.getByRole("button", { name: localized ? "Giao tiếp" : "Speaking", exact: true })).toBeEnabled();
      const screenshotDir = process.env.WKE_PARENT_VISUAL_QA_DIR;
      if (screenshotDir && width !== 320) await page.screenshot({ path: join(screenshotDir, `parent-${locale}-${width}.png`), animations: "disabled" });
      await expect(finder.getByRole("heading")).toHaveText(localized ? "Tìm lớp học phù hợp" : "Find the right class");
      const goal = finder.getByRole("button", { name: localized ? "Giao tiếp" : "Speaking", exact: true });
      await goal.click();
      await expect(goal).toHaveAttribute("aria-pressed", "true");
      await finder.getByRole("button", { name: localized ? "Tìm lớp học" : "Find a class", exact: true }).click();
      const group = finder.getByRole("button", { name: localized ? "9–11 tuổi" : "Ages 9–11" });
      await group.click();
      await expect(group).toHaveAttribute("aria-pressed", "true");
      await finder.getByRole("button", { name: localized ? "Quay lại" : "Back", exact: true }).click();
      await expect(goal).toHaveAttribute("aria-pressed", "true");
      await finder.getByRole("button", { name: localized ? "Tìm lớp học" : "Find a class", exact: true }).click();
      await expect(group).toHaveAttribute("aria-pressed", "true");
      await finder.getByRole("button", { name: localized ? "Tiếp tục" : "Continue", exact: true }).click();
      await expect(finder.getByRole("link", { name: localized ? "Luyện nói về thói quen buổi sáng" : "Try speaking about morning routines" })).toHaveAttribute("href", "/resources/daily-routines/morning-routines");
      await expect(finder).toContainText(localized ? "Chỉ email và sự đồng ý của bạn được gửi đi." : "only your email and consent are sent.");
      expect(received).toHaveLength(0);
      if (screenshotDir && width === 390) await finder.screenshot({ path: join(screenshotDir, `parent-${locale}-inquiry-390.png`), animations: "disabled" });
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
