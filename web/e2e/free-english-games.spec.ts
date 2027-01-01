import { test, expect } from "@playwright/test";

test("resource visitors can open the account-free game room without submitting email", async ({page}) => {
  await page.route("**/api/traffic/**",route=>route.fulfill({status:204}));
  await page.goto("/resources");
  await page.getByRole("link",{name:"Play free English games",exact:true}).click();
  await expect(page).toHaveURL(/\/free-english-games$/);
  await expect(page.getByRole("heading",{name:"Let's play and learn!"})).toBeVisible();
  await expect(page.getByRole("button",{name:/^Play /})).toHaveCount(4);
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
  for(let attempt=0;attempt<48&&matched.size<8;attempt++){
    const first=Array.from({length:8},(_,i)=>i).find(i=>!matched.has(i)&&![...known.values()].includes(i)) ?? Array.from({length:8},(_,i)=>i).find(i=>!matched.has(i))!;
    await tiles.nth(first).click(); const label=await key(first); known.set(label,first);
    const target=partner(label);
    const second=target!==undefined&&known.has(target)?known.get(target)!:(Array.from({length:8},(_,i)=>i).find(i=>i!==first&&!matched.has(i)&&![...known.values()].includes(i))??Array.from({length:8},(_,i)=>i).find(i=>i!==first&&!matched.has(i))!);
    await tiles.nth(second).click();const other=await key(second);known.set(other,second);
    if(other===target){matched.add(first);matched.add(second);}
    await expect(tiles.nth(first)).toHaveAttribute("aria-label", other===target?label:"Hidden memory card");
    if(other===target) await expect(tiles.nth(first)).toBeDisabled();
    else await expect(tiles.nth(first)).toBeEnabled();
  }
  expect(matched.size).toBe(8);
  await page.getByRole("button",{name:"Finish",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Great work!"})).toBeVisible();
  await page.getByRole("button",{name:"Play again"}).click();
  await expect(page.getByRole("button",{name:"Hidden memory card"})).toHaveCount(8);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
