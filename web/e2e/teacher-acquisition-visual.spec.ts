import { expect, test } from "@playwright/test";
import { join } from "node:path";

for (const width of [320, 390, 1440]) {
  test(`teacher acquisition landing at ${width}px`, async ({ page, baseURL, request }) => {
    const origin = new URL(baseURL!).origin;
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.route("**/api/traffic/**", route => route.fulfill({ status: 204 }));
    // Do not open the real signup flow or submit any account or student information.
    await page.route("**/teacher/signup", route => route.fulfill({ status: 200, contentType: "text/html", body: "<h1>Mock signup destination</h1>" }));
    await page.setViewportSize({ width, height: 850 });
    const response = await page.goto("/english-teaching-platform?utm_source=marketing_qa");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    await expect(page.locator("h1")).toHaveText("Online ESL classroom & teaching tools.");
    await expect(page).toHaveTitle(/Online ESL Classroom & Teaching Tools for Tutors/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://weknowenglish.online/english-teaching-platform");
    const signup = page.getByRole("link", { name: "Create a free teacher account", exact: true });
    await expect(signup).toHaveAttribute("href", "/teacher/signup");
    expect((await signup.boundingBox())!.y + (await signup.boundingBox())!.height).toBeLessThan(850);
    const sample = page.getByRole("link", { name: "Try a free sample activity", exact: true });
    await expect(sample).toHaveAttribute("href", "/resources/around-town/directions-practice");
    await expect(page.getByText("No sign-in needed to play the sample.")).toBeVisible();
    await expect(page.getByText("WKE classroom demo with AI participants, not a recording of an actual lesson.")).toBeVisible();
    const chooser = page.getByRole("group", { name: "What would you like to do first?" });
    await expect(chooser.getByRole("button", { name: "Teach live", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(chooser.getByRole("button", { name: "Teach live", exact: true })).toBeEnabled();
    const hero = page.getByAltText("Illustrative WeKnow English live classroom", { exact: false });
    await expect.poll(() => hero.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const screenshots = process.env.WKE_TEACHER_VISUAL_QA_DIR;
    if (screenshots && width !== 320) await page.screenshot({ path: join(screenshots, `teacher-platform-${width}.png`), animations: "disabled" });
    const panel = page.locator("[data-teacher-intent-panel]");
    const resourceGoal = chooser.getByRole("button", { name: "Find resources", exact: true });
    await resourceGoal.focus();
    await resourceGoal.press("Enter");
    await expect(resourceGoal).toHaveAttribute("aria-pressed", "true");
    await expect(panel).toHaveAttribute("data-teacher-intent-panel", "resources");
    await expect(panel.getByRole("link", { name: "Play the free picture quiz" })).toHaveAttribute("href", "/resources/daily-routines#daily-routines-quiz");
    await expect(panel.getByRole("link", { name: "Browse free lesson plans" })).toHaveAttribute("href", "/resources/lesson-plans");
    await expect.poll(() => panel.locator("img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    const createGoal = chooser.getByRole("button", { name: "Create activities", exact: true });
    await createGoal.click();
    await expect(createGoal).toHaveAttribute("aria-pressed", "true");
    await expect(resourceGoal).toHaveAttribute("aria-pressed", "false");
    await expect(panel).toHaveAttribute("data-teacher-intent-panel", "create");
    await expect(panel.getByRole("link", { name: "Create activities with Teacher Beta" })).toHaveAttribute("href", "/teacher/signup");
    await expect(panel.getByRole("link", { name: "See the vocabulary activity guide" })).toHaveAttribute("href", "/articles/create-esl-vocabulary-activities");
    await expect(panel).toContainText("Product screenshot from a synthetic activity-creation test.");
    const homeworkGoal = chooser.getByRole("button", { name: "Homework & reporting", exact: true });
    await homeworkGoal.focus();
    await homeworkGoal.press("Space");
    await expect(panel).toHaveAttribute("data-teacher-intent-panel", "homework");
    await expect(panel).toContainText("Product screenshot with fictional submissions and names.");
    await expect(panel.getByRole("link", { name: "Assign practice with Teacher Beta" })).toHaveAttribute("href", "/teacher/signup");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (screenshots && width === 390) await page.screenshot({ path: join(screenshots, "teacher-platform-homework-390.png"), animations: "disabled" });
    await chooser.getByRole("button", { name: "Teach live", exact: true }).click();
    await expect(panel).toHaveAttribute("data-teacher-intent-panel", "live");
    await expect(panel.getByRole("link", { name: "Start teaching with Teacher Beta" })).toHaveAttribute("href", "/teacher/signup");
    const nav = page.getByRole("navigation", { name: "English teaching tools" });
    await expect(nav.getByRole("link")).toHaveCount(6);
    for (const id of ["library", "create", "live", "homework", "classes", "attendance"]) {
      await expect(page.locator("#" + id)).toHaveCount(1);
      await expect(nav.locator("a[href='#" + id + "']")).toHaveCount(1);
    }
    for (const heading of ["Prepare & create", "Teach & collaborate", "Assign & review"]) await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await nav.getByRole("link", { name: "Automatic classroom attendance" }).click();
    await expect(page.locator("#attendance")).toContainText("separate from the three-student Beta live room");
    await expect(page.locator("#beta-heading").locator("..")).toContainText("up to three students");
    const mainSchema = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(mainSchema["@graph"].find((node: { "@type": string }) => node["@type"] === "WebApplication").featureList).toHaveLength(6);

    // The public student activity is an actual released route, not a preregistration promise.
    const activity = await request.get("/resources/around-town/directions-practice");
    expect(activity.status()).toBe(200);
    expect((await request.get("/resources/daily-routines")).status()).toBe(200);
    await signup.click();
    await expect(page.getByRole("heading", { name: "Mock signup destination" })).toBeVisible();
    let events = await page.evaluate(() => JSON.parse(sessionStorage.getItem("wke:marketing-events:v1") ?? "[]"));
    expect(events).toContainEqual(expect.objectContaining({ name: "teacher_signup_start", props: { cta: "platform_intro_beta", userRole: "teacher" }, path: "/english-teaching-platform" }));
    await page.goto("/english-teaching-platform?utm_source=marketing_qa");
    await page.getByRole("link", { name: "Start with Teacher Beta" }).last().click();
    await expect(page.getByRole("heading", { name: "Mock signup destination" })).toBeVisible();
    events = await page.evaluate(() => JSON.parse(sessionStorage.getItem("wke:marketing-events:v1") ?? "[]"));
    expect(events).toContainEqual(expect.objectContaining({ name: "teacher_signup_start", props: { cta: "platform_beta", userRole: "teacher" }, path: "/english-teaching-platform" }));
  });
}
