import { expect, test, type Browser, type Page } from "@playwright/test";

// These are actual client entrypoints with loopback-only service adapters.
// HTTP admission, realtime SSE and Daily SDK are synthetic, not provider proof.
test.beforeAll(({}, testInfo) => {
  test.skip(testInfo.config.metadata.nativeLocal !== true, "Run only with the explicit native local config.");
});
const baseURL = "http://127.0.0.1:4337";
async function resize(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  const actual = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
  // Windows WebKit reports viewport sizes in physical pixels on scaled displays.
  // Calibrate on the blank page so both engines exercise the named CSS sizes.
  if (actual.width !== width || actual.height !== height) {
    await page.setViewportSize({ width: Math.round(width * width / actual.width), height: Math.round(height * height / actual.height) });
  }
  expect(await page.evaluate(() => [innerWidth, innerHeight])).toEqual([width, height]);
}
async function surface(browser: Browser, id: string, width = 1280, height = 900) {
  const context = await browser.newContext({ baseURL, viewport: { width, height } });
  const errors: string[] = [];
  context.on("page", page => page.on("pageerror", error => errors.push(error.message)));
  await context.addCookies([{ name: "fixture_id", value: id, url: baseURL }]);
  // A popup is intentional in the real teacher entrypoint.
  const page = await context.newPage();
  await resize(page, width, height);
  return { context, page, errors };
}
async function join(page: Page) {
  await page.goto("/virtual-classroom/join");
  await page.getByLabel("Session code").fill("LOCAL1");
  await page.getByRole("button", { name: "Enter classroom" }).click();
  await expect(page.locator('[data-classroom-shell="supabase-native"]')).toBeVisible();
}
async function state(page: Page) { return page.evaluate(() => fetch("/__state").then(r => r.json())); }
async function command(page: Page, body: Record<string, unknown>) {
  const response = await page.request.post("/api/virtual-classroom/vcs_LOCAL1/tools", { data: body });
  expect(response.ok(), await response.text()).toBeTruthy();
}
async function fit(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
}
test.beforeEach(async ({ request }) => { await request.post("/__reset"); });

test("actual host/join, two learners, tools, reconnect, leave/rejoin and intentional End", async ({ browser }) => {
  const teacher = await surface(browser, "teacher");
  const first = await surface(browser, "learner-one", 390, 844);
  const second = await surface(browser, "learner-two", 1024, 768);
  try {
    await teacher.page.goto("/teacher/virtual-classroom/host");
    const popup = teacher.context.waitForEvent("page");
    await teacher.page.getByRole("button", { name: "Start one-off Virtual Classroom" }).click();
    const host = await popup;
    await host.waitForURL("**/virtual-classroom/vcs_LOCAL1");
    await expect(host.locator('[data-classroom-shell="supabase-native"]')).toBeVisible();
    await resize(host, 1280, 900);
    await host.locator("summary").filter({ hasText: /^Join/ }).click();
    await expect(host.getByText("Classroom code", { exact: true })).toBeVisible();
    await expect(host.locator("code")).toHaveText("LOCAL1");
    await host.locator("summary").filter({ hasText: /^Join/ }).click();
    await join(first.page); await join(second.page);
    await expect.poll(async () => (await state(host)).attendance.filter(([, a]: [string, { active: boolean }]) => a.active).length).toBe(3);
    await command(host, { type: "SET_UI_MODE", mode: "learn" });
    await command(host, { type: "SET_ANNOUNCEMENT", message: "Explain your thinking to your partner." });
    for (const page of [host, first.page, second.page]) {
      await expect(page.getByText("Explain your thinking to your partner.")).toBeVisible(); await fit(page);
    }
    await host.getByRole("button", { name: "Student picker", exact: true }).click();
    await host.getByRole("button", { name: "Sync roster", exact: true }).click();
    await host.getByRole("button", { name: "Pick", exact: true }).click();
    await expect.poll(async () => (await state(host)).snapshot.tools.picker.currentStudentIds.length).toBe(1);
    await host.keyboard.press("Escape");
    await host.getByRole("button", { name: "Group maker", exact: true }).click();
    await host.getByRole("button", { name: "Generate", exact: true }).click();
    await expect.poll(async () => (await state(host)).snapshot.tools.groupSet.groups.length).toBeGreaterThan(0);
    await host.keyboard.press("Escape");
    await host.getByRole("button", { name: "Timer", exact: true }).click();
    await host.getByRole("button", { name: "Start", exact: true }).click();
    await expect.poll(async () => (await state(host)).snapshot.tools.timer.status).toBe("running");
    await host.keyboard.press("Escape");
    await host.getByRole("button", { name: "Dice", exact: true }).click();
    await host.getByRole("button", { name: /^Roll/ }).click();
    await expect.poll(async () => (await state(host)).snapshot.tools.randomiser.lastRoll).toBeTruthy();
    await host.keyboard.press("Escape");
    await first.page.reload();
    await expect(first.page.getByText("Explain your thinking to your partner.")).toBeVisible();
    await first.context.setOffline(true);
    await expect(first.page.locator('[data-classroom-recovery-state="reconnecting"]')).toBeVisible();
    await command(host, { type: "SET_ANNOUNCEMENT", message: "Continue after reconnect." });
    await first.page.route("**/runtime", route => route.fulfill({ status: 503, contentType: "application/json", body: '{"error":"Synthetic transient recovery failure"}' }), { times: 1 });
    await first.context.setOffline(false);
    await expect(first.page.getByText("Continue after reconnect.")).toBeVisible();
    await expect(first.page.locator('[data-classroom-recovery-state="recovered"]')).toBeVisible();
    await host.reload();
    await expect(host.getByText("Continue after reconnect.")).toBeVisible();
    first.page.once("dialog", dialog => dialog.accept());
    await first.page.getByRole("button", { name: "Leave classroom", exact: true }).click();
    await expect.poll(async () => (await state(host)).attendance.find(([id]: [string]) => id === "learner-one")?.[1].active).toBe(false);
    await join(first.page);
    await expect.poll(async () => (await state(host)).attendance.filter(([id]: [string]) => id === "learner-one").length).toBe(1);
    await command(host, { type: "SET_UI_MODE", mode: "meeting" });
    for (const page of [host, first.page]) await expect(page.locator('[data-room-view="meeting"]')).toBeVisible();
    host.once("dialog", dialog => dialog.accept());
    await host.getByRole("button", { name: /End.*session|End.*classroom/i }).click();
    for (const page of [host, first.page, second.page]) await expect(page.getByText("Session ended", { exact: true }).first()).toBeVisible();
    expect([...teacher.errors, ...first.errors, ...second.errors]).toEqual([]);
  } finally { await Promise.allSettled([teacher.context.close(), first.context.close(), second.context.close()]); }
});

test("shared board pens, document editing and presentation follow the real native stage", async ({ browser }) => {
  const teacher = await surface(browser, "teacher");
  const learner = await surface(browser, "learner-one", 390, 844);
  try {
    await teacher.page.goto("/teacher/virtual-classroom/vcs_LOCAL1");
    await join(learner.page);
    await command(teacher.page, { type: "SET_UI_MODE", mode: "learn" });
    await expect(learner.page.getByText("Your pen is off")).toBeVisible();
    await teacher.page.getByRole("button", { name: "Teacher pen", exact: true }).click();
    const board = teacher.page.getByLabel("Whiteboard drawing area", { exact: true });
    const box = await board.boundingBox(); expect(box).toBeTruthy();
    await teacher.page.mouse.move(box!.x + 40, box!.y + 40); await teacher.page.mouse.down();
    await teacher.page.mouse.move(box!.x + 120, box!.y + 80, { steps: 5 }); await teacher.page.mouse.up();
    await expect.poll(async () => (await state(teacher.page)).ink.board.strokes.length).toBe(1);
    await teacher.page.getByRole("button", { name: "Student pens", exact: true }).click();
    await expect(learner.page.getByText("Your pen is off")).toHaveCount(0);
    await teacher.page.getByRole("button", { name: "Choose activity", exact: true }).click();
    await teacher.page.getByRole("button", { name: "Shared document", exact: true }).click();
    await teacher.page.getByLabel("Title", { exact: true }).fill("Partner writing");
    await teacher.page.getByRole("button", { name: "Launch", exact: true }).click();
    const editor = teacher.page.locator('[contenteditable="true"]').first();
    await expect(editor).toBeVisible(); await editor.fill("We learn together.");
    await expect(learner.page.locator('[contenteditable="true"]').first()).toContainText("We learn together.");
    await learner.page.locator('[contenteditable="true"]').first().fill("We learn together. I can explain why.");
    await expect(editor).toContainText("I can explain why.");
    await expect(teacher.page.getByRole("button", { name: "Choose another activity", exact: true })).toBeEnabled();
    await teacher.page.getByRole("button", { name: "Choose another activity", exact: true }).click();
    await teacher.page.getByRole("button", { name: "Presentation", exact: true }).click();
    await teacher.page.getByLabel("Title", { exact: true }).fill("Explain and discuss");
    await teacher.page.getByRole("button", { name: "Launch", exact: true }).click();
    await expect(learner.page.getByRole("heading", { name: "Explain and discuss", exact: true })).toBeAttached();
    await teacher.page.getByRole("button", { name: "Edit slide", exact: true }).click();
    await teacher.page.getByRole("button", { name: "Add slide", exact: true }).click();
    await expect.poll(async () => (await state(teacher.page)).binding.slide_index).toBe(1);
    await teacher.page.getByRole("button", { name: "Previous slide", exact: true }).click();
    await expect.poll(async () => (await state(teacher.page)).binding.slide_index).toBe(0);
    await learner.page.reload();
    await expect(learner.page.getByRole("heading", { name: "Explain and discuss", exact: true })).toBeAttached();
    await expect(learner.page.getByRole("button", { name: "Edit slide", exact: true })).toHaveCount(0);
    await fit(teacher.page); await fit(learner.page);
    expect([...teacher.errors, ...learner.errors]).toEqual([]);
  } finally { await Promise.allSettled([teacher.context.close(), learner.context.close()]); }
});

test("Activity Bank opens a real quiz renderer for both roles and restores after refresh", async ({ browser }) => {
  const teacher = await surface(browser, "teacher");
  const learner = await surface(browser, "learner-one", 390, 844);
  try {
    await teacher.page.goto("/teacher/virtual-classroom/vcs_LOCAL1"); await join(learner.page);
    await command(teacher.page, { type: "SET_UI_MODE", mode: "learn" });
    await teacher.page.getByRole("button", { name: "Choose activity", exact: true }).click();
    await teacher.page.getByRole("button", { name: /Animal facts/ }).click();
    for (const page of [teacher.page, learner.page]) await expect(page.getByText("A cat is an animal.", { exact: true })).toBeVisible();
    await learner.page.reload();
    await expect(learner.page.getByText("A cat is an animal.", { exact: true })).toBeVisible();
    await expect(learner.page.getByRole("button", { name: "Choose activity", exact: true })).toHaveCount(0);
    expect([...teacher.errors, ...learner.errors]).toEqual([]);
  } finally { await Promise.allSettled([teacher.context.close(), learner.context.close()]); }
});

test("desktop, tablet and small mobile layouts expose teacher and learner controls", async ({ browser }, testInfo) => {
  for (const id of ["teacher", "learner-one"]) {
    const { context, page, errors } = await surface(browser, id);
    try {
      await page.goto(`${id === "teacher" ? "/teacher" : ""}/virtual-classroom/vcs_LOCAL1`);
      for (const mode of ["meeting", "learn"]) {
        const result = await page.request.post("/api/virtual-classroom/vcs_LOCAL1/tools", {
          headers: { cookie: "fixture_id=teacher" }, data: { type: "SET_UI_MODE", mode },
        });
        expect(result.ok()).toBe(true);
        await expect(page.locator(`[data-room-view="${mode}"]`)).toBeVisible();
        for (const [width, height] of [[1440, 900], [1024, 768], [390, 844], [320, 568]]) {
          await resize(page, width, height);
          await expect(page.getByRole("button", { name: "Leave classroom", exact: true })).toBeVisible();
          await expect(page.getByRole("button", { name: "Leave classroom", exact: true })).toBeInViewport({ ratio: 1 });
          await fit(page);
          if (mode === "learn") {
            const attendance = page.getByRole("button", { name: "Attendance", exact: true });
            await attendance.scrollIntoViewIfNeeded();
            await expect(attendance).toBeInViewport({ ratio: 1 });
            await attendance.click();
            await expect(page.getByRole("dialog", { name: "Attendance", exact: true })).toBeInViewport({ ratio: 1 });
            await page.getByRole("button", { name: "Close", exact: true }).click();
          }
          await page.screenshot({ path: testInfo.outputPath(`${id}-${mode}-${width}.png`) });
        }
      }
      expect(errors).toEqual([]);
    } finally { await context.close(); }
  }
});
