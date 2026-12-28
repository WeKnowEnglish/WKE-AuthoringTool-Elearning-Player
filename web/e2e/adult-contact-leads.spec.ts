import { expect, test } from "@playwright/test";

for (const width of [320, 390, 1440]) {
  test(`adult opt-in is explicit and optional at ${width}px`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const bodies: unknown[] = [];
    let fail = true;
    await page.setViewportSize({ width, height: 844 });
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.route("**/api/traffic/arrival", route => route.fulfill({ status: 204 }));
    await page.route("**/api/traffic/conversion", route => route.fulfill({ status: 204 }));
    await page.route("**/api/leads/contact", route => {
      bodies.push(route.request().postDataJSON());
      expect(route.request().url()).not.toContain("example.test");
      return route.fulfill({ status: fail ? 503 : 200, json: fail ? { error: "Contact requests are temporarily unavailable. Please try again later." } : { ok: true } });
    });
    await page.goto("/?utm_source=marketing_qa");
    const signup = page.getByRole("link", { name: "Create a free teacher account" });
    await expect(signup).toBeVisible();
    await page.getByText("Ask about Teacher Beta", { exact: true }).click();
    const form = page.getByRole("form", { name: "Ask about Teacher Beta" });
    const email = form.getByLabel("Your email address");
    const checkbox = form.getByRole("checkbox");
    await expect(checkbox).not.toBeChecked();
    await email.fill("opted@example.test");
    await form.getByRole("button", { name: "Send contact request" }).click();
    expect(bodies).toEqual([]);
    await checkbox.check();
    await form.getByRole("button", { name: "Send contact request" }).click();
    await expect(form.getByRole("alert")).toContainText("temporarily unavailable");
    expect(await email.inputValue()).toBe("opted@example.test");
    fail = false;
    await form.getByRole("button", { name: "Send contact request" }).click();
    await expect(form.getByRole("status")).toContainText("No account was created");
    await expect(email).toHaveValue("");
    await expect(checkbox).not.toBeChecked();
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toEqual({ email: "opted@example.test", purpose: "teacher_beta", placement: "homepage", consent: true, website: "" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => Object.values(sessionStorage).join("").includes("opted@example.test"))).toBe(false);
    await expect(signup).toHaveAttribute("href", "/teacher/signup");

    await page.goto("/parents?utm_source=marketing_qa");
    await page.getByText("Ask about English classes", { exact: true }).click();
    const parent = page.getByRole("form", { name: "Ask about English classes" });
    await parent.getByLabel("Your email address").fill("parent@example.test");
    await parent.getByRole("checkbox").check();
    await parent.getByRole("button", { name: "Send contact request" }).click();
    await expect(parent.getByRole("status")).toContainText("No account was created");
    expect(bodies.at(-1)).toEqual({ email: "parent@example.test", purpose: "parent_classes", placement: "families", consent: true, website: "" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("resource access is not a forced contact opt-in", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const bodies: unknown[] = [];
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.route("**/api/traffic/arrival", route => route.fulfill({ status: 204 }));
  await page.route("**/api/traffic/conversion", route => route.fulfill({ status: 204 }));
  await page.route("**/api/resources/mini-series/request", route => {
    const input = route.request().postDataJSON();
    bodies.push(input);
    return route.fulfill({ status: 200, json: { token: "synthetic", expiresAt: Date.now() + 10000, ...(input.contactConsent ? { contactSaved: false } : {}) } });
  });
  await page.goto("/resources/daily-routines?utm_source=marketing_qa#teacher-lesson-plans");
  const form = page.locator("#teacher-lesson-plans form");
  await expect(form.getByRole("checkbox")).not.toBeChecked();
  await form.getByLabel("Email address").fill("resource@example.test");
  await form.getByRole("button", { name: "Unlock free downloads" }).click();
  await expect(page.getByText("Downloads unlocked.", { exact: false })).toBeVisible();
  expect(bodies[0]).not.toHaveProperty("contactConsent");
  await page.getByRole("button", { name: "Unlock again with your email" }).click();
  await form.getByLabel("Email address").fill("resource@example.test");
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "Unlock free downloads" }).click();
  await expect(page.getByText("Your download is ready, but the optional contact request could not be saved.", { exact: false })).toBeVisible();
  expect(bodies[1]).toHaveProperty("contactConsent", true);
});
