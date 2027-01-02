import { test, expect } from "@playwright/test";

test("resource visitors can open the account-free game room without submitting email", async ({page}) => {
  await page.route("**/api/traffic/**",route=>route.fulfill({status:204}));
  await page.goto("/resources");
  await page.getByRole("link",{name:"Play free English games",exact:true}).click();
  await expect(page).toHaveURL(/\/free-english-games$/);
  await expect(page.getByRole("heading",{name:"Let's play and learn!"})).toBeVisible();
  await expect(page.getByRole("button",{name:/^Play /})).toHaveCount(10);
  await expect(page.getByText("Free · No account or email needed")).toBeVisible();
  await expect(page.locator("input[type=email]")).toHaveCount(0);
});

for (const width of [320,390,1440]) {
  test(`public quiz, wrong answer, retry and completion at ${width}px`, async ({page,context}) => {
    await page.setViewportSize({width,height:850});
    const outgoing:string[]=[];
    page.on("request", request => {
      if (/\/api\/(?:traffic|diagnostics|leads|auth)|google-analytics\.com|googletagmanager\.com|supabase\.co/.test(request.url())) outgoing.push(request.url());
    });
    await page.goto("/free-english-games?utm_source=tests");
    await expect(page.getByRole("button",{name:"Play At the bakery"})).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href","https://weknowenglish.online/free-english-games");
    await page.getByRole("button",{name:"Play At the bakery"}).click();
    await expect(page.getByText("Which place sells bread and cakes?")).toBeVisible();
    await page.getByRole("button",{name:"library",exact:true}).click();
    await expect(page.getByRole("button",{name:"bakery",exact:true})).toBeEnabled();
    await page.getByRole("button",{name:"bakery",exact:true}).click();
    await page.getByTestId("mc-quiz-next").click();
    await page.getByRole("button",{name:"bread",exact:true}).click();
    await page.getByTestId("mc-quiz-next").click();
    await page.getByRole("button",{name:"cake",exact:true}).click();
    await page.getByTestId("mc-quiz-next").click();
    await expect(page.getByRole("heading",{name:"Great work!"})).toBeVisible();
    await page.getByRole("button",{name:"Play again"}).click();
    await expect(page.getByText("Which place sells bread and cakes?")).toBeVisible();
    await page.getByRole("button",{name:"All games"}).click();
    await expect(page.getByRole("heading",{name:"Pick a game"})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(outgoing).toEqual([]);
    expect((await context.cookies()).filter(cookie=>/^wke_attr|^_ga|^sb-/.test(cookie.name))).toEqual([]);
    expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith("wke:app-diagnostics")))).toEqual([]);
  });
}

test("letter scramble and sentence scramble use the existing playable controls", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/free-english-games");
  await page.getByRole("button",{name:"Play Bakery spelling"}).click();
  for(const word of ["bread","cake","bakery"]){
    for(const letter of word) await page.getByRole("button",{name:new RegExp("^Add letter "+letter+"$","i")}).first().click();
    await page.getByRole("button",{name:word==="bakery"?"Finish":"Next",exact:true}).click();
  }
  await expect(page.getByRole("heading",{name:"Great work!"})).toBeVisible();
  await page.getByRole("button",{name:"Choose another game"}).click();
  await page.getByRole("button",{name:"Play Build your day"}).click();
  for(const words of [["I","brush","my","teeth."],["She","walks","to","school."],["We","eat","dinner","at","six."]]){
    for(const word of words) await page.getByRole("button",{name:word,exact:true}).click();
    await page.getByRole("button",{name:"Check",exact:true}).click();
    await page.getByRole("button",{name:words[0]==="We"?"Finish":"Next",exact:true}).click();
  }
  await expect(page.getByRole("heading",{name:"Great work!"})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("memory game can be completed and restarted", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/free-english-games");
  await page.getByRole("button",{name:"Play Animal memory"}).click();
  await expect(page.getByRole("button",{name:"Hidden memory card"})).toHaveCount(8);
  await expect(page.locator('[data-free-memory-art] img')).toHaveCount(0);
  // Discover paired cards by their visible labels; never inspect or inject app state.
  // The core player keeps its card order deterministic. Reveal one at a time by position,
  // match using the actual text on screen and let the timers settle between attempts.
  const board = page.getByRole("group",{name:"Memory cards"});
  const tiles = board.locator("button");
  const pairs: Record<string,string> = {cat:"It says meow.", duck:"It says quack.", fish:"It has fins and gills.",parrot:"It can copy human words."};
  const partner=(text:string)=>pairs[text]??Object.keys(pairs).find(key=>pairs[key]===text);
  const key = async (i:number) => (await tiles.nth(i).innerText()).trim();
  const known=new Map<string,number>();
  const matched=new Set<number>();
  let mismatches = 0;
  for(let attempt=0;attempt<48&&matched.size<8;attempt++){
    const first=Array.from({length:8},(_,i)=>i).find(i=>!matched.has(i)&&![...known.values()].includes(i)) ?? Array.from({length:8},(_,i)=>i).find(i=>!matched.has(i))!;
    await tiles.nth(first).click(); const label=await key(first); known.set(label,first);
    const target=partner(label);
    const second=target!==undefined&&known.has(target)?known.get(target)!:(Array.from({length:8},(_,i)=>i).find(i=>i!==first&&!matched.has(i)&&![...known.values()].includes(i))??Array.from({length:8},(_,i)=>i).find(i=>i!==first&&!matched.has(i))!);
    await tiles.nth(second).click();const other=await key(second);known.set(other,second);
    if(other===target){matched.add(first);matched.add(second);}
    await expect(tiles.nth(first)).toHaveAttribute("aria-label", other===target?label:"Hidden memory card");
    if(other===target) await expect(tiles.nth(first)).toBeDisabled();
    else {
      mismatches++;
      await expect(tiles.nth(first)).toBeEnabled();
    }
  }
  expect(matched.size).toBe(8);
  expect(mismatches).toBeGreaterThan(0);
  // The visible clue, not the hidden answer or a duplicate image name, remains
  // the accessible card label. Picture cards load only after being revealed.
  for (const [animal, clue] of Object.entries(pairs)) {
    const matchedCard = board.getByRole("button", { name: clue, exact: true });
    const picture = matchedCard.locator('img');
    await expect(picture).toHaveAttribute("src", "/free-notebook-art/animals/" + animal + ".webp");
    await expect(picture).toHaveAttribute("alt", "");
    await expect.poll(()=>picture.evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>0)).toBe(true);
  }
  await page.getByText("Teacher tips",{exact:true}).click();
  await expect(page.getByText("After matching a pair, ask: What can this animal do?")).toBeVisible();
  if (process.env.WKE_NOTEBOOK_CAPTURE) await page.screenshot({path:test.info().outputPath("notebook-memory-illustrated.png"),fullPage:true,animations:"disabled"});
  await page.getByRole("button",{name:"Finish",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Great work!"})).toBeVisible();
  await page.getByRole("button",{name:"Play again"}).click();
  await expect(page.getByRole("button",{name:"Hidden memory card"})).toHaveCount(8);
  await expect(page.locator("[data-free-memory-art] img")).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

for (const width of [320,390,768,1440]) {
  test(`notebook stays responsive across all four real engines at ${width}px`, async ({page, context, baseURL}, testInfo) => {
    const origin=new URL(baseURL!).origin;
    await page.setViewportSize({width,height:900});
    const prohibited:string[]=[];
    page.on("request", request => {
      const u=new URL(request.url());
      if (/\/api\/(?:traffic|diagnostics|leads|auth)|google-analytics\.com|googletagmanager\.com|supabase\.co/.test(u.href) || u.origin !== origin && /^https?:$/.test(u.protocol)) prohibited.push(u.href);
    });
    await page.addInitScript(()=>{
      // Playable public games must not ask for microphone/camera access.
      let mediaRequests=0;
      if(navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{mediaRequests++;throw new Error("Public practice must not request capture");}});
      Object.defineProperty(window,"__freePlayCaptureRequests",{get:()=>mediaRequests});
    });
    await page.goto("/free-english-games?utm_source=notebook-qa");
    const fits=async()=>{
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(await page.locator("input[type=email],input[type=file]").count()).toBe(0);
    };
    await expect(page.getByRole("button",{name:"Play Build your day"})).toBeEnabled();
    const covers=page.locator("[data-free-cover]");
    await expect(covers).toHaveCount(10);
    for(const [i,id] of ["animal-memory","bakery-spelling","routine-sentences","bakery-quiz"].entries()){
      const cover=covers.nth(i);
      await cover.scrollIntoViewIfNeeded();
      await expect(cover).toHaveAttribute("src","/free-notebook-art/covers/"+id+".webp");
      await expect(cover).toHaveAttribute("alt","");
      await expect.poll(()=>cover.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
    }
    await page.evaluate(()=>window.scrollTo(0,0));
    if(process.env.WKE_NOTEBOOK_CAPTURE) await page.screenshot({path:testInfo.outputPath("notebook-catalog.png"),fullPage:true,animations:"disabled"});
    await fits();

    await page.getByRole("button",{name:"Play Build your day"}).press("Enter");
    await expect(page.getByRole("heading",{name:"Build your day",exact:true})).toBeFocused();
    await expect(page.getByText("Put the words in order.")).toBeVisible();
    await expect(page.getByRole("button",{name:"Check",exact:true})).toBeDisabled();
    const picture=page.locator("[data-free-drag-image] img");
    await expect(picture).toBeVisible();
    await expect.poll(()=>picture.evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>0)).toBe(true);
    for(const word of ["I","brush"]) await page.getByRole("button",{name:word,exact:true}).press("Enter");
    await expect(page.getByRole("button",{name:"Check",exact:true})).toBeDisabled();
    if(process.env.WKE_NOTEBOOK_CAPTURE) {await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:testInfo.outputPath("notebook-sentence.png"),fullPage:true,animations:"disabled"});}
    await fits();
    await page.getByRole("button",{name:"Remove word 2: brush",exact:true}).press("Enter");
    await page.getByRole("button",{name:"brush",exact:true}).press("Enter");
    for(const word of ["my","teeth."]) await page.getByRole("button",{name:word,exact:true}).press("Enter");
    await page.getByRole("button",{name:"Check",exact:true}).press("Enter");
    await expect(page.getByRole("status").filter({hasText:"Well done!"})).toBeVisible();
    await expect(page.getByRole("button",{name:"Next",exact:true})).toBeFocused();
    if(process.env.WKE_NOTEBOOK_CAPTURE && width===1440) await page.screenshot({path:testInfo.outputPath("notebook-sentence-feedback.png"),fullPage:true,animations:"disabled"});
    await page.getByRole("button",{name:"Next",exact:true}).press("Enter");
    await expect(page.getByText("2 of 3", {exact:true})).toBeVisible();
    await expect(picture).toHaveAttribute("src", /walk-to-school\.webp/);
    await expect.poll(()=>picture.evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>0)).toBe(true);
    await fits();
    for(const word of ["She","walks","to","school."]) await page.getByRole("button",{name:word,exact:true}).press("Enter");
    await page.getByRole("button",{name:"Check",exact:true}).press("Enter");
    await page.getByRole("button",{name:"Next",exact:true}).click();
    await expect(picture).toHaveAttribute("src", /eat-dinner\.webp/);
    await expect.poll(()=>picture.evaluate((i:HTMLImageElement)=>i.complete&&i.naturalWidth>0)).toBe(true);
    await fits();
    await page.getByRole("button",{name:"All games",exact:true}).press("Enter");

    await page.getByRole("button",{name:"Play Bakery spelling"}).press("Enter");
    await expect(page.getByRole("button",{name:/Add letter /})).toHaveCount(5);
    await fits();
    if(process.env.WKE_NOTEBOOK_CAPTURE) await page.screenshot({path:testInfo.outputPath("notebook-spelling.png"),fullPage:true,animations:"disabled"});
    for(const letter of "bread") await page.getByRole("button",{name:new RegExp("^Add letter "+letter+"$","i")}).first().press("Enter");
    await expect(page.getByRole("button",{name:"Next",exact:true})).toBeVisible();
    await page.getByRole("button",{name:"Next",exact:true}).click();
    await expect(page.getByText("2 of 3",{exact:true})).toBeVisible();
    await fits();
    for(const letter of "cake") await page.getByRole("button",{name:new RegExp("^Add letter "+letter+"$","i")}).first().press("Enter");
    await page.getByRole("button",{name:"Next",exact:true}).click();
    await expect(page.getByText("3 of 3",{exact:true})).toBeVisible();
    await fits();
    await page.getByRole("button",{name:"All games",exact:true}).click();

    await page.getByRole("button",{name:"Play Animal memory"}).press("Enter");
    await expect(page.getByRole("button",{name:"Hidden memory card"})).toHaveCount(8);
    await fits();
    if(process.env.WKE_NOTEBOOK_CAPTURE) await page.screenshot({path:testInfo.outputPath("notebook-memory.png"),fullPage:true,animations:"disabled"});
    await page.getByRole("button",{name:"Hidden memory card"}).first().press("Enter");
    await expect(page.getByRole("button",{name:"Hidden memory card"})).toHaveCount(7);
    await page.getByRole("button",{name:"All games",exact:true}).click();

    await page.getByRole("button",{name:"Play At the bakery"}).press("Enter");
    await expect(page.getByText("Which place sells bread and cakes?")).toBeVisible();
    await page.getByRole("button",{name:"library",exact:true}).press("Enter");
    await expect(page.getByTestId("mc-quiz-feedback")).toBeVisible();
    await page.getByRole("button",{name:"bakery",exact:true}).press("Enter");
    await expect(page.getByTestId("mc-quiz-next")).toBeFocused();
    await fits();
    if(process.env.WKE_NOTEBOOK_CAPTURE) await page.screenshot({path:testInfo.outputPath("notebook-quiz.png"),fullPage:true,animations:"disabled"});
    await page.getByTestId("mc-quiz-next").press("Enter");
    await expect(page.getByText("2 of 3",{exact:true})).toBeVisible();
    await page.getByRole("button",{name:"All games",exact:true}).click();

    // Teacher tools are optional local practice tips, not an email or signup gate.
    await expect(page.getByRole("heading",{name:"Pick a game"})).toBeVisible();
    expect(prohibited).toEqual([]);
    expect((await context.cookies()).filter(cookie=>/^wke_attr|^_ga|^sb-/.test(cookie.name))).toEqual([]);
    expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>/^wke:app-diagnostics|^wke_attr|^_ga/.test(key)))).toEqual([]);
    expect(await page.evaluate(()=>Reflect.get(window,"__freePlayCaptureRequests"))).toBe(0);
  });
}


// SSR still offers a readable catalogue and adult resources, but game launch
// controls become enabled only when React can actually handle activation.
test("catalogue cannot lose an early game launch before hydration", async ({browser, baseURL}) => {
  const context = await browser.newContext({javaScriptEnabled:false});
  try {
    const page = await context.newPage();
    await page.goto(baseURL + "/free-english-games");
    await expect(page.getByRole("heading",{name:"Pick a game"})).toBeVisible();
    for (const button of await page.getByRole("button",{name:/^Play /}).all()) await expect(button).toBeDisabled();
    await expect(page.getByRole("link",{name:"Resources",exact:true})).toBeVisible();
  } finally { await context.close(); }
});
