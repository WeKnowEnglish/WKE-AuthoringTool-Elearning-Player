import { expect, test, type Page } from "@playwright/test";

// Unrelated homepage journeys run after the optional interest prompt has been dismissed.
test.beforeEach(async ({ page }) => { await page.addInitScript(() => sessionStorage.setItem("wke:homepage-lead-prompt:v1", "shown")); });

const cards = [
  { clue: "A child sits up in bed, stretching and yawning.", answer: "I wake up." },
  { clue: "A child holds a toothbrush to his mouth and carries a cup.", answer: "I brush my teeth." },
  { clue: "A child lifts a spoon from a bowl of cereal at the table.", answer: "I eat breakfast." },
];

function mockHomepageArrival(page: Page) {
  // The homepage sends a separate existing first-touch ping on load.
  return page.route("**/api/traffic/arrival", (route) => route.fulfill({
    status: 204,
    headers: { "Set-Cookie": "wke_attr_ping=; Path=/; Max-Age=0" },
  }));
}

for (const [device, viewport] of [
  ["phone", { width: 390, height: 844 }],
  ["desktop", { width: 1440, height: 960 }],
] as const) {
  test(`a signed-out visitor can play the daily routines sample on ${device}`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    await page.setViewportSize(viewport);
    // Prevent analytics, remote media, or any signed-in service calls in QA.
    await page.route("**/*", (route) => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());
    await mockHomepageArrival(page);

    await page.goto("/?utm_source=marketing_qa");
    await expect.poll(() => page.evaluate(() => Object.values(sessionStorage).some((value) => value.includes("homepage_view")))).toBe(true);
    const hero = page.getByRole("link", { name: "Play the free Daily Routines picture quiz" });
    await expect(hero).toHaveAttribute("href", "/resources/daily-routines#daily-routines-quiz");
    await expect(page.getByRole("link", { name: "Open the WKE Library" })).toHaveAttribute(
      "href", "/login?portal=teacher&next=%2Fteacher%2Factivity-builder%2Flibrary",
    );
    await expect(page.getByRole("link", { name: "Create a free teacher account" })).toHaveAttribute("href", "/teacher/signup");
    await hero.click();
    await expect(page).toHaveURL(/\/resources\/daily-routines#daily-routines-quiz$/);
    const sample = page.getByRole("region", { name: "Daily Routines Picture Quiz" });
    await expect(sample).toBeVisible();
    await expect(sample).toHaveAttribute("id", "daily-routines-quiz");
    await expect.poll(() => page.evaluate(() => Object.values(sessionStorage).some((value) => value.includes("homepage_view")))).toBe(true);
    await expect.poll(() => page.evaluate(() => document.cookie)).not.toContain("wke_attr_ping=");
    const readClientState = () => page.evaluate(() => ({
      // The untouched app shell queues generic Web Vitals while people use any control.
      local: Object.fromEntries(Object.entries(localStorage).filter(([key]) => key !== "wke:app-diagnostics:queue:v1")),
      session: Object.fromEntries(Object.entries(sessionStorage).filter(([key]) => key !== "wke:app-diagnostics:v1")),
      cookie: document.cookie,
    }));
    const initialClientState = await readClientState();
    const unexpectedRequests: string[] = [];
    const conversionEvents: string[] = [];
    page.on("request", (request) => {
      const { origin: targetOrigin, pathname } = new URL(request.url());
      if (targetOrigin === origin && pathname === "/api/traffic/conversion" && request.method() === "POST") {
        const payload = request.postDataJSON();
        if (Object.keys(payload).length !== 1 || !["landing_view", "resource_preview", "activity_preview", "activity_play"].includes(payload.event)) unexpectedRequests.push("Unexpected conversion event payload");
        else conversionEvents.push(payload.event);
        return;
      }
      if (targetOrigin === origin && pathname === "/api/diagnostics/events") {
        if (cards.some(({ answer }) => request.postData()?.includes(answer))) {
          unexpectedRequests.push("Sample answer in app diagnostics");
        }
        return;
      }
      if (targetOrigin !== origin || request.method() !== "GET" || pathname.startsWith("/api/")) {
        unexpectedRequests.push(`${request.method()} ${request.url()}`);
      }
    });
    for (let index = 0; index < cards.length; index++) {
      const card = cards[index]!;
      await expect(sample.getByText(`Question ${index + 1} of 3`)).toBeVisible();
      const image = sample.getByRole("img", { name: card.clue });
      await expect(image).toBeVisible();
      await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth), { timeout: 30_000 }).toBeGreaterThan(0);
      if (index === 0) {
        await sample.getByRole("button", { name: "I brush my teeth." }).click();
        await expect(sample.getByRole("status")).toHaveText("Not quite. Take another look and try again.");
        await expect(sample.getByRole("button", { name: "Next question" })).toHaveCount(0);
      }
      const option = sample.getByRole("button", { name: card.answer });
      if (index === 1) await option.press("Enter");
      else await option.click();
      await expect(sample.getByRole("status")).toHaveText(`That's right! ${card.answer}`);
      await expect(option).toBeDisabled();
      const next = sample.getByRole("button", { name: index === 2 ? "Finish sample" : "Next question" });
      expect((await next.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      if (index === 1) await next.press("Enter");
      else await next.click();
    }

    const completeHeading = sample.getByRole("heading", { name: "You matched all three routines!" });
    await expect(completeHeading).toBeVisible();
    await expect(completeHeading).toBeFocused();
    await expect(sample.getByRole("link", { name: "Get the Daily Routines lesson plans" })).toHaveAttribute(
      "href", "#teacher-lesson-plans",
    );
    await sample.getByRole("button", { name: "Play again" }).click();
    await expect(sample.getByText("Question 1 of 3")).toBeVisible();
    await expect(sample.getByRole("status")).toBeEmpty();
    await expect(sample.getByRole("heading", { name: "Which sentence matches the picture?" })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    expect(await readClientState()).toEqual(initialClientState);
    const diagnosticQueues = await page.evaluate(() => [
      localStorage.getItem("wke:app-diagnostics:queue:v1"),
      sessionStorage.getItem("wke:app-diagnostics:v1"),
    ].join("\n"));
    for (const { answer } of cards) expect(diagnosticQueues).not.toContain(answer);
    await expect.poll(() => conversionEvents.includes("activity_play")).toBe(true);
    expect(unexpectedRequests).toEqual([]);
  });
}

test("the sample remains playable if the picture cannot load", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    const requestedImage = url.searchParams.get("url") ?? url.pathname;
    return url.origin !== origin || requestedImage.startsWith("/wke-preview/daily-routines/")
      ? route.abort() : route.continue();
  });
  await mockHomepageArrival(page);
  await page.goto("/resources/daily-routines?utm_source=marketing_qa#daily-routines-quiz");
  const sample = page.getByRole("region", { name: "Daily Routines Picture Quiz" });
  await expect(sample.getByText("Picture clue: A child sits up in bed, stretching and yawning.")).toBeVisible();
  await expect(sample.getByRole("heading", { name: "Which sentence matches the clue?" })).toBeVisible();
  await sample.getByRole("button", { name: "I wake up." }).click();
  await expect(sample.getByRole("status")).toHaveText("That's right! I wake up.");
});

test("the homepage exposes its search copy and the Daily Routines pack link", async ({ page, request }) => {
  const response = await request.get("/");
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html).toMatch(/<title>English Teaching Platform for Teachers.*WeKnow English<\/title>/);
  expect(html).toMatch(/<meta name="description" content="Teach English with ready-made ESL activities/);
  expect(html).toContain('rel="canonical" href="https://weknowenglish.online"');

  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("An online ESL classroom built for teachers.");
  await expect(page.getByRole("heading", { name: "Free ESL lesson plans and classroom games" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Teacher sign in" })).toHaveAttribute("href", "/login?portal=teacher");
  await expect(page.getByRole("banner").getByRole("link", { name: "Student sign in" })).toHaveAttribute("href", "/students");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await page.getByRole("link", { name: /Daily Routines ESL lesson plans/ }).click();
  await expect(page).toHaveURL(/\/resources\/daily-routines$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Daily Routines ESL Lesson Plan for Kids");
  const pack = page.locator("#companion-daily-routines");
  await expect(pack.getByRole("heading", { name: "Daily Routines" })).toBeVisible();
  await expect(pack.getByRole("link", { name: "Unlock Daily Routines PowerPoint slides" })).toHaveAttribute("href", "#mini-series-email");
});
