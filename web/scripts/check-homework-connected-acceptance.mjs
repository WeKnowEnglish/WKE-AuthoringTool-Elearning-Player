// Connected local acceptance: actual teacher editor + learner routes + writing review route.
// Authentication, data and mutation boundaries are synthetic; no grade is manufactured.
import { chromium, webkit } from "playwright";
import { expect } from "@playwright/test";
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:" + (process.env.PORT || 4551);
for (const [name, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const browser = await engine.launch({ headless: true, executablePath: process.env[name === "chromium" ? "QA_CHROMIUM_EXECUTABLE" : "QA_WEBKIT_EXECUTABLE"] });
  const context = await browser.newContext({ viewport: { width: name === "webkit" ? 390 : 1440, height: 844 } });
  try {
    const page = await context.newPage(), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
    await page.goto(origin + "/teacher/classes/fixture-class?tab=students&view=homework&role=plus");
    await page.getByRole("button", { name: "Assign work", exact: true }).click();
    await page.getByRole("heading", { name: "Prepare assignment", exact: true }).waitFor();
    await page.getByLabel("Activity type", { exact: true }).selectOption("writing_prompt");
    await page.getByLabel("Title", { exact: true }).fill("Synthetic garden writing acceptance");
    await page.getByLabel("Writing prompt", { exact: true }).fill("Write two sentences about your garden.");
    await page.getByLabel("Minimum words (optional)", { exact: true }).fill("3");
    await page.getByLabel("Everyone in this class", { exact: true }).uncheck();
    await page.getByLabel("Leo", { exact: true }).uncheck();
    await page.getByRole("button", { name: "Save & assign", exact: true }).click();
    await page.locator("[data-class-work]").waitFor();
    const homework = await page.evaluate(() => JSON.parse(localStorage.getItem("fixture-authoring"))[0]);
    assert.equal(homework.status, "assigned"); assert.equal(homework.payload.type, "writing_prompt"); assert.deepEqual(homework.targetStudentIds, ["maya"]);
    const learnerUrl = origin + "/homework/" + homework.id + "?band=a1&student=maya&role=student";
    const teacherUrl = origin + "/teacher/classes/fixture-class/homework-writing-results/" + homework.id + "?role=plus&acceptance=1";
    const openLearner = async () => { await page.goto(learnerUrl); await page.getByRole("button", { name: "Start homework", exact: true }).click(); };
    const writing = page.getByRole("textbox", { name: "Your writing", exact: true });
    const reloadLearner = async () => { await page.reload(); await page.getByRole("button", { name: "Start homework", exact: true }).click(); };
    const first = "I planted beans in my garden. I watered them today.";
    const final = "I planted beans in my garden. My friend and I watered the green plants today.";
    await openLearner(); await writing.fill(first); await reloadLearner(); await expect(writing).toHaveValue(first);
    await page.getByRole("button", { name: "Save draft", exact: true }).click(); await page.getByText("Draft saved.", { exact: true }).waitFor();
    await page.goto(teacherUrl); const review = page.locator("[data-homework-review]"); await review.waitFor();
    await review.getByRole("button", { name: /^Maya/ }).click(); await review.getByText(first, { exact: true }).waitFor();
    assert.equal(await review.getByRole("spinbutton").count(), 0);
    await openLearner(); await expect(writing).toHaveValue(first);
    await writing.fill(""); await reloadLearner(); await expect(writing).toHaveValue("");
    await writing.fill(final); await page.evaluate(() => sessionStorage.setItem("fixture-fault", "reject-save")); await context.setOffline(true);
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await page.getByText("We couldn't save to your teacher. Check your connection and try again.", { exact: true }).waitFor();
    await expect(writing).toHaveValue(final); await context.setOffline(false);
    await page.getByRole("button", { name: "Retry save", exact: true }).click(); await page.getByText("Draft saved.", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Submit", exact: true }).click(); await page.getByRole("heading", { name: "Submitted!", exact: true }).waitFor();
    await page.goto(teacherUrl); await review.waitFor(); await review.getByRole("button", { name: /^Maya/ }).click();
    await review.getByText(final, { exact: true }).waitFor();
    assert.equal(await review.getByRole("spinbutton").count(), 0); assert.equal(await review.getByRole("button", { name: /Save grade|Save review/ }).count(), 0);
    assert.equal(await review.getByRole("button", { name: /^Leo/ }).count(), 0);
    const saved = await page.evaluate(id => JSON.parse(localStorage.getItem("wke-acceptance-writing:maya:" + id)), homework.id);
    assert.equal(saved.status, "submitted"); assert.equal(saved.text, final);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("fixture-authoring")).length), 1);
    assert.deepEqual(errors, []);
    console.log(name + ": actual teacher editor on class homework URL -> one assigned saved prompt/cohort -> generic learner entry redirect -> immediate device recovery -> acknowledged draft visible in actual teacher review -> explicit blank -> offline failure/retry -> submitted text visible without any invented grade; synthetic boundaries only.");
  } finally { await context.close(); await browser.close(); }
}
