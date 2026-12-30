import { chromium, webkit } from "playwright";
import { expect } from "@playwright/test";
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:" + (process.env.PORT || 4543);
const overview = new Set(["picture_cloze", "definition_match", "cloze_choice", "cloze_open", "read_and_answer", "picture_story"]);
for (const [name, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const browser = await engine.launch({ headless: true, executablePath: process.env[name === "chromium" ? "QA_CHROMIUM_EXECUTABLE" : "QA_WEBKIT_EXECUTABLE"] });
  const context = await browser.newContext({ viewport: { width: name === "webkit" ? 390 : 1440, height: 844 } });
  try {
    const page = await context.newPage(), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const open = async (id, student = "fictional-learner", secondary = false) => {
      await page.goto(origin + (secondary ? "/secondary/homework/" : "/primary/homework/") + id + "?band=" + (secondary ? "a2" : "a1") + "&student=" + student);
      await page.getByRole("button", { name: "Start homework", exact: true }).click();
    };
    const enter = async kind => {
      if (overview.has(kind)) await page.getByRole("button", { name: "Start", exact: true }).click();
      if (kind === "picture_story") {
        while (!(await page.getByRole("button", { name: "Answer questions", exact: true }).count())) await page.getByRole("button", { name: "Next", exact: true }).click();
        await page.getByRole("button", { name: "Answer questions", exact: true }).click();
      }
    };
    const resume = async kind => { await page.reload(); await page.getByRole("button", { name: "Start homework", exact: true }).click(); if (kind) await enter(kind); };
    const kinds = ["picture_cloze", "verb_table", "sentence_columns", "word_annotation", "picture_writing", "question_writing", "definition_match", "cloze_choice", "cloze_open", "read_and_answer", "picture_story"];
    for (const kind of kinds) {
      await open("legacy-" + kind); await enter(kind);
      const doc = await page.evaluate(kind => window.__legacy.find(item => item.id === "legacy-" + kind).payload.document, kind);
      if (["picture_cloze", "verb_table", "picture_writing", "question_writing", "cloze_open", "picture_story"].includes(kind)) {
        const field = page.getByRole("textbox").first(); await field.fill("unfinished learner text");
        await resume(kind); await expect(field).toHaveValue("unfinished learner text");
        await field.fill(""); await resume(kind); await expect(field).toHaveValue("");
      } else if (kind === "sentence_columns") {
        const piece = doc.challenges[0].pieces[0], label = doc.columns[0].label;
        await page.getByRole("button", { name: piece.text, exact: true }).click();
        const column = page.getByRole("button", { name: new RegExp("^" + label) }).first(); await column.click();
        await resume(kind); await expect(column).toContainText(piece.text);
        await page.getByRole("button", { name: "Clear", exact: true }).first().click();
        await resume(kind); await expect(column).not.toContainText(piece.text);
      } else if (kind === "word_annotation") {
        const token = doc.sentences.flatMap(sentence => sentence.tokens).find(token => token.role === "adjective");
        await page.getByRole("button", { name: token.text + ", not marked", exact: true }).first().click();
        await resume(kind); const marked = page.getByRole("button", { name: token.text + ", marked as adjective", exact: true }).first();
        await marked.waitFor(); await marked.click(); await resume(kind);
        await page.getByRole("button", { name: token.text + ", not marked", exact: true }).first().waitFor();
      } else if (kind === "definition_match") {
        const pair = doc.pairs[0]; await page.getByRole("button", { name: pair.word, exact: true }).click();
        await page.getByRole("button").filter({ hasText: pair.definition }).click();
        await resume(kind); await expect(page.getByRole("button", { name: pair.word, exact: true })).toBeDisabled();
      } else if (kind === "cloze_choice") {
        const select = page.getByRole("combobox").first(); const value = await select.locator("option").nth(1).getAttribute("value");
        await select.selectOption(value); await resume(kind); await expect(select).toHaveValue(value);
        await select.selectOption(""); await resume(kind); await expect(select).toHaveValue("");
      } else {
        const text = doc.questions[0].options[0].text, choice = page.getByRole("button", { name: text, exact: true });
        await choice.click(); await resume(kind); await expect(choice).toHaveClass(/border-teal-600/);
      }
    }
    console.log(name + ": legacy adapters restored");
    // Account isolation and accidental departure use the actual learner entry point.
    await open("legacy-cloze_open"); await enter("cloze_open");
    await page.getByRole("textbox").first().fill("private unfinished work");
    await open("legacy-cloze_open", "fictional-other"); await enter("cloze_open"); await expect(page.getByRole("textbox").first()).toHaveValue("");
    await open("legacy-cloze_open"); await enter("cloze_open"); await expect(page.getByRole("textbox").first()).toHaveValue("private unfinished work");
    await page.goto(origin + "/primary?band=a1&student=fictional-learner"); await page.goBack();
    await page.getByRole("button", { name: "Start homework", exact: true }).click(); await enter("cloze_open");
    await expect(page.getByRole("textbox").first()).toHaveValue("private unfinished work");
    const expected = await page.evaluate(() => window.__legacy.find(item => item.id === "legacy-cloze_open").payload.document.segments.filter(segment => segment.type === "gap").map(segment => segment.correctAnswers[0]));
    const fields = page.getByRole("textbox"); for (let index = 0; index < expected.length; index++) await fields.nth(index).fill(expected[index]);
    await page.getByRole("button", { name: "Check my passage", exact: true }).click();
    await context.setOffline(true); await page.getByRole("button", { name: "Done", exact: true }).click();
    await page.getByText("We couldn't confirm completion. Check your connection and try again.", { exact: true }).waitFor();
    await context.setOffline(false); await page.getByRole("button", { name: "Try again", exact: true }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("wke-fixture-finished-legacy-cloze_open"))).not.toBeNull();
    assert.equal(await page.getByRole("textbox").count(), 0, "Retry must not replay the activity");
    console.log(name + ": legacy completion retry restored");
    // Frozen Studio fill-blanks retains partial/blank input; other Studio types are separately listed as unverified.
    await open("studio-fill"); const studioField = page.getByRole("textbox").first(); await studioField.fill("partial studio answer");
    await resume(); await expect(studioField).toHaveValue("partial studio answer");
    await studioField.fill(""); await resume(); await expect(studioField).toHaveValue("");
    const studioExpected = await page.evaluate(() => window.__work.find(item => item.id === "studio-fill").payload.pack.screens[0].blanks.map(blank => blank.acceptable[0]));
    for (let index = 0; index < studioExpected.length; index++) await page.getByRole("textbox").nth(index).fill(studioExpected[index]);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("button", { name: "Next", exact: true })).toBeEnabled();
    // The existing next-arrow callout animates continuously; click its visible target without a stability wait.
    await page.getByRole("button", { name: "Next", exact: true }).click({ force: true });
    await page.getByRole("textbox").first().fill("second screen draft");
    await resume(); await expect(page.getByRole("textbox").first()).toHaveValue("second screen draft");
    console.log(name + ": studio input and cursor restored");
    // Fake microphone bytes test persistence only; no device, student or hosted provider access.
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
      window.MediaRecorder = class {
        state = "inactive"; mimeType = "audio/webm";
        start() { this.state = "recording"; }
        stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["fictional-audio-bytes"], { type: "audio/webm" }) }); this.onstop?.(); }
      };
    });
    await open("recording", "fictional-media");
    await page.getByRole("button", { name: "Start recording", exact: true }).click(); await page.getByRole("button", { name: "Stop", exact: true }).click();
    await page.getByText("Recording kept on this device. Save answer to send it to your teacher.", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Activity 2: Another activity", exact: true }).click();
    await page.getByRole("button", { name: "Activity 1: A spoken answer", exact: true }).click();
    await page.getByLabel("Play your recorded answer").waitFor(); await resume(); await page.getByLabel("Play your recorded answer").waitFor();
    await open("recording", "fictional-other-media"); await expect(page.getByRole("button", { name: "Start recording", exact: true })).toBeEnabled();
    assert.equal(await page.getByLabel("Play your recorded answer").count(), 0);
    await open("recording", "fictional-media"); await page.getByLabel("Play your recorded answer").waitFor();
    await context.setOffline(true); await page.getByRole("button", { name: "Save answer", exact: true }).click();
    await page.getByText("We couldn't upload your recording. Your clip is still here. Check your connection and try again.", { exact: true }).waitFor();
    await expect(page.getByRole("button", { name: "Save answer", exact: true })).toBeEnabled();
    await context.setOffline(false); await resume(); await page.getByLabel("Play your recorded answer").waitFor();
    await page.evaluate(() => sessionStorage.setItem("fixture-fault", "delay-media"));
    await page.getByRole("button", { name: "Save answer", exact: true }).evaluate(button => { button.click(); button.click(); });
    await expect.poll(() => page.evaluate(() => window.__fixtureActions.filter(action => action.name === "saveHomeworkCollectionSpeakingRecording").length)).toBe(1);
    await page.getByRole("button", { name: "Activity 2: Another activity", exact: true }).click();
    await page.getByRole("textbox").fill("Another part remains mine.");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("wke-fixture-recordings:fictional-media:recording"))).not.toBeNull();
    await expect(page.getByRole("textbox")).toHaveValue("Another part remains mine.");
    await page.getByRole("button", { name: "Activity 1: A spoken answer", exact: true }).click();
    await page.getByRole("button", { name: "Save answer", exact: true }).click();
    await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeDisabled();
    assert.equal(await page.evaluate(async () => { const uploads = window.__fixtureActions.filter(action => action.name === "saveHomeworkCollectionSpeakingRecording"); return uploads.at(-1).args[0].get("audio").text(); }), "fictional-audio-bytes");
    await resume(); await page.getByLabel("Play your recorded answer").waitFor();
    assert.equal(await page.getByRole("button", { name: "Save answer", exact: true }).count(), 0, "Only confirmed server recording remains after successful upload");
    // The other two assigned recording producers pass the same authenticated scope.
    await page.goto(origin + "/secondary?band=a2&student=fictional-template-media");
    await page.evaluate(() => localStorage.setItem("wke-fixture-template:fictional-template-media:secondary-template", JSON.stringify({ status: "in_progress", content: { schemaVersion: 1, parts: Object.fromEntries(["community-sequence", "past-corrections", "irregular-dialogue", "past-question-choice"].map(id => [id, { answers: { acknowledged: "saved" }, correct: 1, total: 1 }])) } })));
    await open("secondary-template", "fictional-template-media", true);
    await page.getByRole("button", { name: "Start recording", exact: true }).click(); await page.getByRole("button", { name: "Stop", exact: true }).click();
    await page.getByText("Recording kept on this device. Save answer to send it to your teacher.", { exact: true }).waitFor();
    await resume(); await page.getByLabel("Play your recorded answer").waitFor();
    await page.goto(origin + "/primary/homework/assessment?band=a1&student=fictional-assessment-media");
    await page.getByRole("button", { name: "Start assessment", exact: true }).click();
    await page.getByRole("button", { name: "Review", exact: true }).click();
    const speakingTitle = await page.evaluate(() => window.__assessment.sections.flatMap(section => section.parts).find(part => part.kind === "speaking_picture_differences").title);
    await page.getByRole("button").filter({ hasText: speakingTitle }).click();
    await page.getByRole("button", { name: "Start recording", exact: true }).click(); await page.getByRole("button", { name: "Stop", exact: true }).click();
    await page.getByText("Recording kept on this device. Save answer to send it to your teacher.", { exact: true }).waitFor();
    await page.reload();
    await expect(page.getByRole("button", { name: "Start assessment", exact: true }).or(page.getByLabel("Play your recorded answer"))).toBeVisible();
    if (await page.getByRole("button", { name: "Start assessment", exact: true }).count()) await page.getByRole("button", { name: "Start assessment", exact: true }).click();
    await page.getByLabel("Play your recorded answer").waitFor();
    assert.deepEqual(errors, []);
    console.log(name + ": eleven legacy input reloads, explicit blanks, account/back recovery, offline completion retry without replay, Studio fill-blanks recovery; mock recording reload/part navigation/account isolation/offline retry/double-click/late upload isolation/confirmed reload; Secondary and A2 recording recovery.");
  } finally { await context.close(); await browser.close(); }
}
