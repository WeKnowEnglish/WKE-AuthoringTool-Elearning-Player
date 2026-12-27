import { expect, test } from "@playwright/test";

test("a signed-out mobile visitor can explore two packs and open signup with the correct destination", async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  const events = new Set<string>();
  page.on("request", request => {
    if (new URL(request.url()).pathname === "/api/traffic/conversion" && request.method() === "POST") events.add(request.postDataJSON().event);
  });
  for (const pack of [
    {resource:"/resources/animals",label:"Try the Animals digital pack (no account needed)",practice:"/resources/animals/animal-clues",teacher:"/teacher/activity-builder/animals"},
    {resource:"/resources/school-things",label:"Try the School Things digital pack (no account needed)",practice:"/resources/school-things/borrow-and-return",teacher:"/teacher/activity-builder/school-things"}
  ]) {
    events.clear();
    await page.goto(pack.resource + "?utm_source=funnel_qa");
    await page.getByRole("link",{name:pack.label,exact:true}).click();
    await expect.poll(() => new URL(page.url()).pathname, { timeout: 30_000 }).toBe(pack.practice);
    await page.getByRole("button",{name:"Next activity",exact:true}).click();
    await expect.poll(() => events.has("activity_preview")).toBe(true);
    await expect.poll(() => events.has("activity_play")).toBe(true);
    await page.getByRole("link",{name:"Assign this activity to my class"}).click();
    await expect(page.getByRole("heading",{name:"Teacher sign up"})).toBeVisible({timeout:30_000});
    expect(new URL(page.url()).searchParams.get("next")).toBe(pack.teacher);
    await expect.poll(() => events.has("signup_clicked")).toBe(true);
    await expect.poll(() => events.has("signup_form_opened")).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
