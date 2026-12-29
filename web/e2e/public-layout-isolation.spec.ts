import { expect, test } from "@playwright/test";

const publicRoutes = [
  ["/", "An online ESL classroom built for teachers."],
  ["/resources", "Free English teaching resources"],
  ["/articles", "English teaching articles"],
  ["/english-teaching-platform", "Online ESL classroom & teaching tools."],
] as const;

for (const width of [390, 1440]) {
  test(`public discovery stays independent of student rewards at ${width}px`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.setViewportSize({ width, height: 844 });
    const rewardRequests: string[] = [];
    const conversionEvents: string[] = [];
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname;
      if (path === "/rest/v1/rpc/import_primary_local_rewards") rewardRequests.push(path);
      if (path === "/api/traffic/conversion" && request.method() === "POST") {
        conversionEvents.push(request.postDataJSON().event);
      }
    });
    await page.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.route("**/api/traffic/arrival", (route) => route.fulfill({
      status: 204,
      headers: { "Set-Cookie": "wke_attr_ping=; Path=/; Max-Age=0" },
    }));
    await page.route("**/api/traffic/conversion", (route) => route.fulfill({ status: 204 }));
    for (const [path, heading] of publicRoutes) {
      const previous = conversionEvents.filter((event) => event === "landing_view").length;
      await page.goto(path + "?utm_source=marketing_qa");
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      const consent = page.getByRole("button", { name: "No thanks" });
      if (await consent.isVisible()) await consent.click();
      await expect.poll(() => conversionEvents.filter((event) => event === "landing_view").length).toBeGreaterThan(previous);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => localStorage.getItem("wke-progress-v1"))).toBeNull();
      expect(rewardRequests).toEqual([]);
      const canonical = path === "/" ? "https://weknowenglish.online" : "https://weknowenglish.online" + path;
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
    }
    // The same root layout still supports the actual student doorway and browser history.
    await page.getByRole("link", { name: "Student sign in", exact: true }).first().click();
    await expect(page).toHaveURL(/\/students$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/english-teaching-platform\?/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
}
