import { expect, test } from "@playwright/test";

const base = "/resources/daily-routines";
const template = "/teacher/activity-builder/quizzes?template=daily-routines-listening";

test("listen, retry and finish two different stories on a phone with no account", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 });
  const response = await page.goto(base);
  expect(response?.ok()).toBeTruthy();
  await page.getByRole("link", { name: "Try the listening activity" }).click();
  const game = page.locator("#daily-routines-listening");
  await expect(game.getByRole("heading", {name: "Listen to two mornings"})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const transcript = game.locator("details");
  await expect(transcript).not.toHaveAttribute("open", "");
  await game.getByRole("button", {name: "Listen to the story"}).click();
  await expect(game.getByRole("button", {name: "Pause story"})).toBeVisible();
  await expect.poll(() => game.locator("audio").evaluate(el => (el as HTMLAudioElement).currentTime)).toBeGreaterThan(0.1);
  await game.getByRole("button", {name: "Pause story"}).click();
  await game.getByRole("button", {name: "Eat breakfast", exact: true}).click();
  await game.getByRole("button", {name: "Undo last"}).click();
  await expect(game.getByRole("button", {name: "Eat breakfast", exact: true})).toBeEnabled();
  const order = async (...labels: string[]) => {
    for (const name of labels) await game.getByRole("button", {name, exact: true}).click();
    await game.getByRole("button", {name: "Check my order"}).click();
  };
  await order("Wake up", "Eat breakfast", "Brush my teeth");
  await expect(game.getByRole("status")).toContainText("Not quite");
  await game.getByRole("button", {name: "Reset order"}).click();
  await order("Wake up", "Brush my teeth", "Eat breakfast");
  await expect(game.getByRole("status")).toContainText("right order");
  await game.getByRole("button", {name: "Next story"}).click();
  await expect(game.getByRole("heading", {name: /Sam’s morning/})).toBeVisible();
  await expect(game.locator("audio")).toHaveAttribute("src", /sam-morning-v1.mp3$/);
  await game.getByText("Read the transcript (optional)", {exact: true}).click();
  await expect(game.getByText("Hi! I'm Sam. First, I wake up. Then, I eat breakfast. Finally, I brush my teeth.", {exact: true})).toBeVisible();
  await order("Wake up", "Eat breakfast", "Brush my teeth");
  await expect(game.getByRole("status")).toContainText("Both stories complete!");
  await game.getByRole("button", {name: "Play again"}).click();
  await expect(game.getByRole("heading", {name: /Alex’s morning/})).toBeVisible();
});

test("teacher handoff keeps the template in the ordinary sign-in return path", async ({ page }) => {
  await page.goto(base);
  const link = page.getByRole("link", {name: "Open the class version"});
  await expect(link).toHaveAttribute("href", template);
  await link.click();
  await page.waitForURL(url => url.pathname === "/login" && url.searchParams.get("portal") === "teacher");
  expect(new URL(page.url()).searchParams.get("next")).toBe(template);
});
