import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { expect } from "@playwright/test";
const origin = "http://127.0.0.1:" + (process.env.PORT || 4528);
for (const [name, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const browser = await engine.launch({ headless: true, executablePath: process.env[name === "chromium" ? "QA_CHROMIUM_EXECUTABLE" : "QA_WEBKIT_EXECUTABLE"] });
  const context = await browser.newContext({ viewport: { width: name === "webkit" ? 390 : 1440, height: 844 } });
  try {
    const page = await context.newPage(), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const open = async (id, student, secondary = false) => {
      await page.goto(origin + (secondary ? "/secondary" : "/primary") + "/homework/" + id + "?band=" + (secondary ? "a2" : "a1") + "&student=" + student);
      const start = page.getByRole("button", { name: "Start homework", exact: true });
      if (id !== "assessment") await start.click();
    };
    const resume = async () => {
      await page.reload();
      const start = page.getByRole("button", { name: "Start homework", exact: true });
      if (!page.url().includes("/homework/assessment")) await start.click();
    };
    // Each objective opens through the real route with only prior server evidence.
    for (let index = 0; index < 4; index++) {
      const student = "objective-" + index;
      await page.goto(origin + "/primary?student=" + student);
      await page.evaluate(({ student, index }) => {
        const prior = window.__template.sections.slice(0, index);
        localStorage.setItem("wke-fixture-template:" + student + ":template-writing", JSON.stringify({ status: "in_progress", content: { schemaVersion: 1, parts: Object.fromEntries(prior.map(part => [part.id, { answers: { prior: "acknowledged" }, correct: 1, total: 1 }])) } }));
      }, { student, index });
      await open("template-writing", student);
      if (index === 0) {
        await page.getByRole("button", { name: "Start", exact: true }).click();
        const field = page.getByRole("textbox", { name: "Answer for picture 1" });
        await field.fill("learner word"); await resume();
        await page.getByRole("button", { name: "Start", exact: true }).click();
        assert.equal(await field.inputValue(), "learner word");
        await field.fill(""); await resume();
        await page.getByRole("button", { name: "Start", exact: true }).click();
        await expect(field).toHaveValue("");
      } else if (index === 1) {
        await page.getByRole("button", { name: "favourite, not marked", exact: true }).click();
        await resume(); await page.getByRole("button", { name: "favourite, marked as adjective", exact: true }).waitFor();
        await page.getByRole("button", { name: "favourite, marked as adjective", exact: true }).click();
        await resume(); await page.getByRole("button", { name: "favourite, not marked", exact: true }).waitFor();
      } else if (index === 2) {
        const sample = await page.evaluate(() => { const p = window.__template.sections[2]; return { piece: p.challenges[0].pieces[0], column: p.columns[0] }; });
        await page.getByRole("button", { name: sample.piece.text, exact: true }).click();
        const column = page.getByRole("button", { name: new RegExp("^" + sample.column.label) }).first();
        await column.click(); await resume();
        await expect(column).toContainText(sample.piece.text);
        await page.getByRole("button", { name: "Clear", exact: true }).first().click();
        await resume(); await expect(column).not.toContainText(sample.piece.text);
      } else {
        const field = page.getByRole("textbox").first();
        await field.fill("learner verb"); await resume(); assert.equal(await field.inputValue(), "learner verb");
        await field.fill(""); await resume(); await expect(field).toHaveValue("");
      }
    }
    // Secondary: order, text, dialogue and selected choice, plus failed exact save.
    const secondaryIds = ["community-sequence", "past-corrections", "irregular-dialogue", "past-question-choice"];
    for (let index = 0; index < secondaryIds.length; index++) {
      const student = "secondary-" + index;
      await page.goto(origin + "/secondary?band=a2&student=" + student);
      await page.evaluate(({ student, index, ids }) => {
        const parts = Object.fromEntries(ids.slice(0, index).map(id => [id, { answers: { prior: "acknowledged" }, correct: 1, total: 1 }]));
        localStorage.setItem("wke-fixture-template:" + student + ":secondary-template", JSON.stringify({ status: "in_progress", content: { schemaVersion: 1, parts } }));
      }, { student, index, ids: secondaryIds });
      await open("secondary-template", student, true);
      if (index === 0) {
        await page.getByRole("button", { name: "Move event A down", exact: true }).click();
        const order = await page.locator("ol").innerText();
        await resume(); await expect.poll(() => page.locator("ol").innerText()).toBe(order);
      } else if (index === 1 || index === 2) {
        const fields = page.getByRole("textbox"); await fields.first().fill("unsaved learner answer");
        await resume(); await expect(fields.first()).toHaveValue("unsaved learner answer");
        await fields.first().fill(""); await resume(); await expect(fields.first()).toHaveValue("");
        if (index === 1) {
          for (let i = 0; i < await fields.count(); i++) await fields.nth(i).fill("actual learner answer " + i);
          await page.getByRole("button", { name: "Check answers", exact: true }).click();
          await page.evaluate(() => sessionStorage.setItem("fixture-fault", "reject-save"));
          await page.getByRole("button", { name: "Save and continue", exact: true }).click();
          await page.getByText("We couldn't save your work. Check your connection and try again.", { exact: true }).waitFor();
          await page.getByRole("button", { name: "Save and continue", exact: true }).click();
          await page.getByText("Part saved.", { exact: true }).waitFor();
          const saved = await page.evaluate(student => JSON.parse(localStorage.getItem("wke-fixture-template:" + student + ":secondary-template")).content.parts["past-corrections"].answers, student);
          assert.equal(saved["correction-1"], "actual learner answer 0");
        }
      } else {
        const choice = page.getByRole("button", { name: "did", exact: true }).first();
        await choice.click(); await resume(); await expect(choice).toHaveAttribute("aria-pressed", "true");
      }
    }
    // Repeated Secondary activities mount separately but retain both device copies.
    await page.goto(origin + "/secondary?band=a2&student=repeated-parts");
    await page.evaluate(() => {
      const answers = Object.fromEntries(window.__secondary.corrections.questions.map(q => [q.id, q.answer]));
      const snapshot = { answers, correct: 6, total: 6 };
      localStorage.setItem("wke-fixture-template:repeated-parts:secondary-mixed", JSON.stringify({ status: "in_progress", content: { schemaVersion: 1, parts: { "corrections-1": snapshot, "corrections-2": snapshot } } }));
    });
    await open("secondary-mixed", "repeated-parts", true);
    const repeatedField = page.getByRole("textbox").first();
    await page.getByRole("button", { name: "Activity 1: Corrections 1", exact: true }).click();
    await repeatedField.fill("first independent edit");
    await page.getByRole("button", { name: "Activity 2: Corrections 2", exact: true }).click();
    await repeatedField.fill("second independent edit");
    await page.getByRole("button", { name: "Activity 1: Corrections 1", exact: true }).click();
    await expect(repeatedField).toHaveValue("first independent edit");
    await page.getByRole("button", { name: "Activity 2: Corrections 2", exact: true }).click();
    await expect(repeatedField).toHaveValue("second independent edit");
    await page.getByRole("button", { name: "Activity 3: Write about your day", exact: true }).click();
    await page.getByRole("textbox", { name: /What did you do today/ }).fill("I read a book.");
    await page.getByRole("button", { name: "Submit homework", exact: true }).click();
    await page.getByText("Save this activity before submitting: Corrections 1, Corrections 2", { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.__fixtureActions.filter(action => action.name === "saveHomeworkCollectionAttempt" && action.args[0].submit).length), 0);
    await page.getByRole("button", { name: "Activity 1: Corrections 1", exact: true }).click();
    await page.getByRole("button", { name: "Check answers", exact: true }).click();
    await page.getByRole("button", { name: "Save and continue", exact: true }).click();
    await expect.poll(() => page.evaluate(id => JSON.parse(localStorage.getItem("wke-fixture-template:repeated-parts:secondary-mixed")).content.parts[id].answers["correction-1"], "corrections-" + 1)).toBe("first independent edit");
    await page.getByRole("button", { name: "Activity 2: Corrections 2", exact: true }).click();
    await expect(repeatedField).toHaveValue("second independent edit");
    await page.getByRole("button", { name: "Check answers", exact: true }).click();
    await page.getByRole("button", { name: "Save and continue", exact: true }).click();
    await expect.poll(() => page.evaluate(id => JSON.parse(localStorage.getItem("wke-fixture-template:repeated-parts:secondary-mixed")).content.parts[id].answers["correction-1"], "corrections-" + 2)).toBe("second independent edit");
    await page.getByRole("button", { name: "Activity 3: Write about your day", exact: true }).click();
    await page.getByRole("button", { name: "Submit homework", exact: true }).click();
    await page.getByText("Homework submitted", { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.__fixtureActions.filter(action => action.name === "saveHomeworkCollectionAttempt" && action.args[0].submit).length), 1);
    // A denied device store must not let final submit discard a changed saved part.
    await page.goto(origin + "/secondary?band=a2&student=quota-parts");
    await page.evaluate(() => {
      const answers = Object.fromEntries(window.__secondary.corrections.questions.map(q => [q.id, q.answer]));
      const snapshot = { answers, correct: 6, total: 6 };
      localStorage.setItem("wke-fixture-template:quota-parts:secondary-mixed", JSON.stringify({ status: "in_progress", content: { schemaVersion: 1, parts: { "corrections-1": snapshot, "corrections-2": snapshot } } }));
    });
    await open("secondary-mixed", "quota-parts", true);
    await page.getByRole("button", { name: "Activity 1: Corrections 1", exact: true }).click();
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      window.__restoreStorage = () => { Storage.prototype.setItem = original; };
      Storage.prototype.setItem = function(key, value) { if (key.startsWith("wke-homework-collection-draft")) throw Error("Synthetic quota"); return original.call(this, key, value); };
    });
    await page.getByRole("textbox").first().fill("changed without device backup");
    await page.getByText("This device cannot keep a backup. Save this part before leaving.", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Activity 3: Write about your day", exact: true }).click();
    await page.getByRole("textbox", { name: /What did you do today/ }).fill("I read a book.");
    await page.getByRole("button", { name: "Submit homework", exact: true }).click();
    await page.getByText("Save this activity before submitting: Corrections 1", { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.__fixtureActions.filter(action => action.name === "saveHomeworkCollectionAttempt" && action.args[0].submit).length), 0);
    await page.evaluate(() => window.__restoreStorage());
    // Assessment: force a refresh before debounce, then retry transport failure.
    const student = "assessment-recovery";
    await page.goto(origin + "/primary?student=" + student);
    await page.evaluate(student => {
      const definition = window.__assessment;
      localStorage.setItem("wke-fixture-assessment:" + student + ":assessment", JSON.stringify({ schemaVersion: 1, attemptId: "fixture-assessment", definitionId: definition.id, contentVersion: definition.contentVersion, status: "in_progress", activePartId: "listening-part-2", responses: {}, startedAt: "2026-12-28T00:00:00Z", updatedAt: "revision-1", submittedAt: null }));
    }, student);
    await open("assessment", student);
    const field = page.getByRole("textbox").first(); await field.fill("before debounce");
    await page.reload(); await field.waitFor(); await expect(field).toHaveValue("before debounce");
    await page.evaluate(() => sessionStorage.setItem("fixture-fault", "reject-save"));
    await field.fill("retry this actual answer");
    await page.getByRole("button", { name: "Retry saving assessment", exact: true }).waitFor();
    await page.getByRole("button", { name: "Retry saving assessment", exact: true }).click();
    await page.getByText("Saved", { exact: true }).waitFor();
    await field.fill(""); await page.reload(); await field.waitFor(); await expect(field).toHaveValue("");
    await field.fill("final learner answer");
    await page.getByText("Saved", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Review", exact: true }).click();
    page.on("dialog", dialog => dialog.accept());
    await page.evaluate(() => sessionStorage.setItem("fixture-fault", "lost-submit"));
    await page.getByRole("button", { name: "Submit assessment", exact: true }).click();
    await page.getByRole("button", { name: "Retry saving assessment", exact: true }).waitFor();
    await page.getByRole("button", { name: "Submit assessment", exact: true }).click();
    await page.getByText("Assessment submitted", { exact: true }).waitFor();
    assert.equal(await page.evaluate(student => localStorage.getItem("wke-fixture-assessment:" + student + ":assessment:commits"), student), "1");
    await page.reload(); await page.getByText("Assessment submitted", { exact: true }).waitFor();
    assert.equal(await page.getByRole("textbox").count(), 0);
    assert.deepEqual(errors, []);
    console.log(name + ": 4 Primary objective adapters, 4 Secondary inputs, repeated-part isolation and quota final guard, intentional clears, failed-save exact retry, A2 before-debounce recovery and lost-submit retry with one commit; immutable assessment reload.");
  } finally { await context.close(); await browser.close(); }
}
