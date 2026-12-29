import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import seasonalRelease from "../content/released-media/seasonal-printables-v1.json";
import { expect, test } from "@playwright/test";
import { TRAFFIC_ATTR_COOKIE, parseAttributionCookie } from "../lib/traffic/attribution";
import { SEASONAL_HUB_PATH, SEASONAL_PACKS, SEASONAL_ROUTES, WINTER_SCIENCE_PATH } from "../lib/lesson-plans/seasonal-printables";

function sha256(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

test("winter hub is linked from resources and the games guide, with six canonical HTML sitemap entries", async ({page, request}) => {
  const sourcePaths = ["/resources", "/articles/no-prep-english-games"];
  for (const source of sourcePaths) {
    const html = await request.get(source);
    expect(html.ok()).toBe(true);
    const body = await html.text();
    expect(body).toContain(`href="${SEASONAL_HUB_PATH}"`);
    if (source === "/resources") expect(body).toContain(`href="${WINTER_SCIENCE_PATH}"`);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of SEASONAL_ROUTES) {
    expect(sitemap.split(`<loc>https://weknowenglish.online${path}</loc>`)).toHaveLength(2);
  }
  expect(sitemap).not.toContain("/api/resources/seasonal/");
  expect(sitemap).not.toContain(".pdf");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /api/resources/seasonal/");
  expect(robots).toContain("Disallow: /api/");

  for (const width of [320, 1440]) {
    await page.setViewportSize({width, height: 950});
    const response = await page.goto(SEASONAL_HUB_PATH);
    expect(response?.ok()).toBe(true);
    expect(response?.headers()["x-robots-tag"]).toMatch(/noindex/i);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://weknowenglish.online${SEASONAL_HUB_PATH}`);
    for (const pack of SEASONAL_PACKS) {
      expect(await page.locator(`a[href="${pack.path}"]`).count()).toBeGreaterThan(0);
    }
    await expectNoHorizontalOverflow(page);
  }
});

for (const pack of SEASONAL_PACKS) {
  test(`${pack.slug} is readable on a phone and downloads its exact PDF, signed out`, async ({page, request}) => {
    await page.setViewportSize({width: 320, height: 850});
    const response = await page.goto(pack.path + "?utm_source=funnel_qa");
    expect(response?.ok()).toBe(true);
    expect(response?.headers()["x-robots-tag"]).toMatch(/noindex/i);
    await expect(page).toHaveTitle(new RegExp(pack.seoTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://weknowenglish.online${pack.path}`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", pack.seoDescription);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expectNoHorizontalOverflow(page);
    const illustration = page.getByRole("img", {name:pack.preview.alt}).first();
    await illustration.scrollIntoViewIfNeeded();
    await expect.poll(async () => illustration.evaluate((node) => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);

    if (pack.secondPreview) {
      const extra = page.getByRole("img", {name: pack.secondPreview.alt});
      await extra.scrollIntoViewIfNeeded();
      await expect.poll(async () => extra.evaluate((node) => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      await expect(page.getByRole("heading", {name: "Try a light and shadows starter"})).toBeVisible();
      await expect(page.getByRole("link", {name: "See all winter printables"})).toHaveAttribute("href", SEASONAL_HUB_PATH);
    }
    const link = page.locator(`a[href="${pack.downloadPath}"]`).first();
    await expect(link).toBeVisible();
    const firstTouch = (await page.context().cookies()).find(cookie => cookie.name === TRAFFIC_ATTR_COOKIE);
    expect(parseAttributionCookie(firstTouch?.value)?.utmSource).toBe("funnel_qa");
    const emittedRequest = page.waitForRequest(req => req.method() === "GET" && new URL(req.url()).pathname === pack.downloadPath);
    const [download, fileRequest] = await Promise.all([page.waitForEvent("download"), emittedRequest, link.click()]);
    // A real browser PDF navigation must carry its actual first-touch cookie.
    expect((await fileRequest.allHeaders()).cookie).toContain(`${TRAFFIC_ATTR_COOKIE}=${firstTouch!.value}`);
    expect(await download.failure()).toBeNull();
    const filenames: Record<string, string> = {
      "christmas-coloring-pages": "WeKnow-English-Christmas-and-Cosy-Winter-Colouring-Book.pdf",
      "christmas-winter-worksheets-ks1": "WeKnow-English-Christmas-and-Cosy-Winter-KS1.pdf",
      "christmas-winter-worksheets-ks2": "WeKnow-English-Christmas-and-Cosy-Winter-KS2.pdf",
      "christmas-winter-maths-worksheets": "WeKnow-English-Christmas-and-Cosy-Winter-Maths-Activity-Book.pdf",
      "winter-science-worksheets": "WeKnow-English-Winter-Science-Lab-KS1-KS2.pdf",
    };
    const filename = download.suggestedFilename();
    expect(filename).toBe(filenames[pack.slug]);
    const actual = await readFile((await download.path())!);
    const expected = seasonalRelease.files.find(file => file.filename === filename)!;
    expect(expected).toBeDefined();
    expect(actual.subarray(0, 5).toString()).toBe("%PDF-");
    expect(actual.byteLength).toBe(expected.bytes);
    expect(sha256(actual)).toBe(expected.sha256);
    if (pack.path === WINTER_SCIENCE_PATH) {
      expect(sha256(actual)).toBe("c9a330727cdccde4a9bf986110963822275d20cba7954083535291eecfb287a4");
    }
    const head = await request.head(pack.downloadPath);
    expect(head.status()).toBe(200);
    expect(head.headers()["content-type"]).toBe("application/pdf");
    // Next may omit Content-Length on HEAD; the downloaded GET body above verifies size.
    const headLength = head.headers()["content-length"];
    if (headLength) expect(headLength).toBe(String(expected.bytes));
    expect(head.headers()["x-robots-tag"]).toMatch(/noindex/i);
    expect((await head.body()).length).toBe(0);
  });
}

test("an unknown seasonal download is absent, and the existing mini-series still requires a token", async ({request}) => {
  const missing = await request.get("/api/resources/seasonal/not-a-pack");
  expect(missing.status()).toBe(404);
  expect(missing.headers()["x-robots-tag"]).toMatch(/noindex/i);
  const gated = await request.get("/api/resources/mini-series/download?resource=lesson-pack-a1-routines");
  expect(gated.status()).toBe(401);
});

test("seasonal contact is optional, preserves the free PDF links, and offers a real deeper resource path", async ({ page }) => {
  // Isolate the fixture from actual leads; no consented contact is sent to production.
  const captured: unknown[] = [];
  await page.route("**/api/leads/contact", async route => {
    captured.push(route.request().postDataJSON());
    await route.fulfill({ json: { ok: true } });
  });
  await page.route("**/api/traffic/**", route => route.fulfill({ status: 204 }));
  await page.setViewportSize({width: 320, height: 900});
  const pack = SEASONAL_PACKS[0]!;
  await page.goto(pack.path + "?utm_source=funnel_qa");
  const download = page.locator(`a[href="${pack.downloadPath}"]`).first();
  await expect(download).toBeVisible();
  await expect(page.getByText("No email or account needed.", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore free lesson-plan packs" })).toHaveAttribute("href", "/resources#teacher-lesson-plans");
  await page.getByText("Ask about Teacher Beta", { exact: true }).click();
  const form = page.getByRole("form", { name: "Ask about Teacher Beta" });
  await form.getByRole("textbox", { name: "Your email address" }).fill("teacher@example.test");
  const consent = form.getByRole("checkbox");
  await expect(consent).not.toBeChecked();
  await form.getByRole("button", { name: "Send contact request" }).click();
  expect(captured).toHaveLength(0);
  await consent.check();
  await form.getByRole("button", { name: "Send contact request" }).click();
  await expect(form.getByRole("status")).toHaveText("We received your request. No account was created.");
  expect(captured).toEqual([{ email: "teacher@example.test", purpose: "teacher_beta", placement: "resources", consent: true, website: "" }]);
  await expect(download).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
