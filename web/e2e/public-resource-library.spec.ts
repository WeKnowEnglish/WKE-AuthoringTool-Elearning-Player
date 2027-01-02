import { expect, test } from "@playwright/test";

for (const width of [320,390,1440]) {
  test(`resource library search, categories, filters and contact tab at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:850});
    await page.route("**/api/traffic/**", route=>route.fulfill({status:204}));
    await page.goto("/resources?utm_source=resource_catalog_qa");
    const consent=page.getByRole("button",{name:"No thanks"});
    if(await consent.isVisible()) await consent.click();
    await expect(page.getByRole("heading",{level:1,name:"Free English teaching resources"})).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href","https://weknowenglish.online/resources");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const search=page.getByRole("searchbox",{name:"Search resources, topics or skills"});
    await search.fill("winter science");
    await expect(page.getByRole("list",{name:"Matching teaching resources"}).getByRole("link",{name:/View Winter science worksheets/i})).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("1 resource");
    await page.getByRole("button",{name:"Clear filters"}).click();
    await page.getByRole("button",{name:"Printables",exact:true}).click();
    await expect(page.getByRole("status")).toHaveText("5 resources");
    if(width<640) await page.getByRole("button",{name:"Filters",exact:true}).click();
    await page.getByLabel("Learner age",{exact:true}).selectOption("Adults");
    await expect(page.getByRole("heading",{name:"No matching resources yet"})).toBeVisible();
    await page.getByRole("button",{name:"Clear filters"}).first().click();
    await expect(page.getByRole("button",{name:/Show more resources/})).toBeVisible();
    await page.getByRole("button",{name:/Show more resources/}).click();
    await expect(page.getByRole("list",{name:"Matching teaching resources"}).getByRole("listitem")).toHaveCount(24);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const tab=page.getByRole("button",{name:"Get free teaching resources"});
    await expect(tab).toBeEnabled();
    await tab.click();
    const dialog=page.getByRole("dialog",{name:"Free teaching resources"});
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox",{name:"Your email address"})).toBeVisible();
    await expect(dialog.getByRole("checkbox")).not.toBeChecked();
    const requests: unknown[]=[];
    await page.route("**/api/leads/contact", route=>{
      requests.push(route.request().postDataJSON());
      return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({ok:true})});
    });
    await dialog.getByRole("textbox",{name:"Your email address"}).fill("resource-qa@example.com");
    await dialog.getByRole("checkbox").check();
    await dialog.getByRole("button",{name:"Send contact request"}).click();
    await expect(dialog.getByRole("status")).toContainText("We received your request");
    expect(requests).toEqual([{email:"resource-qa@example.com",purpose:"free_resources",placement:"resources",consent:true,website:""}]);
    await dialog.getByRole("button",{name:"Not now, close resource contact"}).click();
    await expect(dialog).not.toBeVisible();
    await expect(tab).toBeFocused();
  });
}

test("resource index exposes existing links and legacy download anchors", async ({page,request}) => {
  const body = await (await request.get("/resources")).text();
  for (const path of ["/resources/lesson-plans/a1-morning-routines","/resources/winter-printables","/resources/winter-science-worksheets","/resources/school-things","/easy-readers/where-is-milo","/articles/no-prep-english-games","/resources/animals/animal-clues"]) {
    expect(body).toContain('href="'+path+'"');
  }
  await page.goto("/resources#lesson-pack-a1-routines");
  await expect(page.locator("#lesson-pack-a1-routines")).toBeVisible();
  await expect(page.getByLabel("Email address",{exact:true})).toBeVisible();
  await page.goto("/resources#teacher-lesson-plans");
  await expect(page.locator("#teacher-lesson-plans")).toBeVisible();
});
