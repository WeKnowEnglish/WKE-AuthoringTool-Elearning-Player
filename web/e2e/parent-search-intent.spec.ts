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
      const finder = page.locator("#find-class");
      const cta = finder.getByRole("button", { name: localized ? "Nhận báo giá" : "Get my quote", exact: true });
      await expect(cta).toBeEnabled();
      await expect(cta).toHaveCount(1);
      await expect(page.locator("#family-faq")).toHaveCount(0);
      await expect(page.getByAltText("Brady Myers", { exact: true })).toHaveCount(1);
      await expect(page.getByAltText("Ms. Thao", { exact: true })).toHaveCount(1);
      const price = finder.getByTestId("quote-pack-price");
      const unit = finder.getByTestId("quote-lesson-price");
      const money = (v: number) => new Intl.NumberFormat(localized ? "vi-VN" : "en-US", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(v).replace(/\s+/g, " ");
      await expect(price).toHaveText(money(1500000));
      await expect(unit).toHaveText(money(187500));
      const screenshotDir = process.env.WKE_PARENT_VISUAL_QA_DIR;
      if (screenshotDir && width !== 320) await page.screenshot({ path: join(screenshotDir, `parent-${locale}-${width}.png`), animations: "disabled", fullPage: true });
      const select = async (name: string, value: string) => {
        await finder.locator(`label:has(input[name="${name}"][value="${value}"])`).click();
        await expect(finder.locator(`input[name="${name}"][value="${value}"]`)).toBeChecked();
      };
      await select("lesson-length", "80");
      await expect(price).toHaveText(money(2400000));
      await expect(unit).toHaveText(money(300000));
      await select("class-format", "individual");
      await expect(price).toHaveText(money(6400000));
      await expect(unit).toHaveText(money(800000));
      await select("lesson-length", "50");
      await expect(price).toHaveText(money(4000000));
      await expect(unit).toHaveText(money(500000));
      await finder.locator("details summary").click();
      await finder.getByLabel(localized ? "Mục tiêu học tập" : "Learning focus").selectOption(localized ? "Giao tiếp" : "Speaking");
      await finder.getByLabel(localized ? "Nhóm tuổi" : "Age group").selectOption(localized ? "9–11 tuổi" : "Ages 9–11");
      await cta.click();
      const dialog = page.getByRole("dialog", { name: localized ? "Nhận báo giá lớp học" : "Get your class quote" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: localized ? "Đóng yêu cầu báo giá" : "Close quote request" })).toBeFocused();
      await expect(dialog).toContainText(money(4000000));
      await expect(dialog).toContainText(localized ? "Không gửi thông tin của trẻ." : "No child information is sent.");
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(cta).toBeFocused();
      await cta.click();
      await expect(dialog).toBeVisible();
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
      expect(received).toEqual(Array(2).fill({ email: "parent-seo@example.test", purpose: "parent_classes", placement: "families", consent: true, website: "", quote: {format: "individual", minutes: 50} }));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await dialog.getByRole("button", { name: localized ? "Đóng yêu cầu báo giá" : "Close quote request" }).click();
      await page.locator('a[href="' + counterpart + '"]').first().click();
      await expect(page).toHaveURL(new RegExp(counterpart + "$"), { timeout: 30_000 });
    });
  }
}
