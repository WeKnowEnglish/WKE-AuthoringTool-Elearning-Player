import { expect, test } from "@playwright/test";
import { WKE_DIGITAL_LIBRARY_PACKS } from "../lib/digital-packs/library-catalog";

test("complete digital collection opens all thirteen packs without network", async ({page}) => {
  const file = process.env.FINAL_DIGITAL_OFFLINE_FILE;
  test.skip(!file, "Set the offline collection file.");
  const requests: string[] = [];
  page.on("request", r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
  await page.context().setOffline(true);
  await page.setViewportSize({width: 390, height: 900});
  await page.goto(file!);
  const nav = page.getByRole("navigation", {name:"Choose a pack"});
  await expect(nav.getByRole("button")).toHaveCount(13);
  for (const entry of WKE_DIGITAL_LIBRARY_PACKS) {
    const button = nav.locator(`button[data-pack="${entry.packId}"]`);
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed","true");
    await expect(page.getByRole("navigation",{name:"Lessons",exact:true}).getByRole("button")).toHaveCount(3);
    await expect(page.getByRole("region").first()).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
  expect(requests).toEqual([]);
});

test("teacher Library stays behind sign-in", async ({page}) => {
  await page.goto("/teacher/activity-builder/library");
  await page.waitForURL(url => url.pathname === "/login" && url.searchParams.get("portal") === "teacher");
  expect(new URL(page.url()).searchParams.get("next")).toBe("/teacher/activity-builder/library");
  await expect(page.getByText("Ready-to-teach digital kits (13)")).toHaveCount(0);
});
