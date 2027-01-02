import { expect, test, type Page } from "@playwright/test";
import market from "../content/digital-packs/market-v1.json";
import town from "../content/digital-packs/around-town-v1.json";

const titles = {
  "school-things":"School Things",
  animals:"Animals: Describe and Guess",
  "daily-routines":"Daily Routines",
  "fruit-and-vegetables":"At the Market",
  "clothes-for-the-weather":"Clothes for the Weather",
  "around-town":"Around Town",
} as const;
type Slug = keyof typeof titles;
const href=(slug:Slug)=>"/free-english-games?pack="+slug;
const fits=async(page:Page,width=390)=>expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

async function loadPack(page:Page, slug:Slug, width=390) {
  await page.setViewportSize({width,height:850});
  const prohibited:string[]=[];
  page.on("request", request=>{
    const url=new URL(request.url());
    if (/\/api\/(?:traffic|diagnostics|leads|auth)|supabase\.co|google-analytics\.com|googletagmanager\.com/.test(url.href)) prohibited.push(url.href);
  });
  await page.addInitScript(()=>{
    let captures=0;
    if(navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{captures++;throw new Error("Public free play must not capture media");}});
    Object.defineProperty(window,"__freePlayCaptureRequests",{get:()=>captures});
  });
  await page.goto(href(slug));
  await expect(page.getByRole("heading",{name:titles[slug],exact:true})).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href","https://weknowenglish.online/free-english-games");
  await fits(page,width);
  return async()=>{
    await expect(page.getByRole("heading",{name:"Great work!"})).toBeVisible();
    await expect(page.getByRole("region",{name:"Say it out loud"})).toBeVisible();
    await expect(page.getByText("Nothing is recorded or scored.",{exact:false})).toBeVisible();
    await expect(page.locator("input[type=email], input[type=file], textarea")).toHaveCount(0);
    expect(prohibited).toEqual([]);
    const cookies=await page.context().cookies();
    expect(cookies.filter(cookie=>/^wke_attr|^_ga|^sb-/.test(cookie.name))).toEqual([]);
    expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>/answer|progress|submission|diagnostics|wke_attr/i.test(key)))).toEqual([]);
    expect(await page.evaluate(()=>Reflect.get(window,"__freePlayCaptureRequests"))).toBe(0);
    await fits(page,width);
  };
}
async function sentence(page:Page, words:readonly string[],last=false) {
  const check=page.getByRole("button",{name:"Check",exact:true});
  await expect(check).toBeDisabled();
  for(const word of words) await page.getByRole("button",{name:word,exact:true}).press("Enter");
  await check.press("Enter");
  await page.getByRole("button",{name:last?"Finish":"Next",exact:true}).click();
}
async function quiz(page:Page,answer:string) {
  await page.getByRole("button",{name:answer,exact:true}).click();
  await page.getByTestId("mc-quiz-next").click();
}
async function memory(page:Page,pairs:Record<string,string>) {
  const count=Object.keys(pairs).length*2;
  const board=page.getByRole("group",{name:"Memory cards"});
  const tiles=board.locator("button");
  await expect(board.getByRole("button",{name:"Hidden memory card"})).toHaveCount(count);
  await expect(board.locator("img")).toHaveCount(0);
  const indices=Array.from({length:count},(_,i)=>i);
  const partner=(label:string)=>pairs[label]??Object.keys(pairs).find(key=>pairs[key]===label);
  const key=async(i:number)=>(await tiles.nth(i).innerText()).trim();
  const known=new Map<string,number>();
  const matched=new Set<number>();
  for(let attempt=0;attempt<48&&matched.size<count;attempt++){
    const first=indices.find(i=>!matched.has(i)&&![...known.values()].includes(i)) ?? indices.find(i=>!matched.has(i))!;
    await tiles.nth(first).click(); const label=await key(first); known.set(label,first);
    const target=partner(label);
    expect(target).toBeDefined();
    const second=target!==undefined&&known.has(target)?known.get(target)!:(indices.find(i=>i!==first&&!matched.has(i)&&![...known.values()].includes(i))??indices.find(i=>i!==first&&!matched.has(i))!);
    await tiles.nth(second).click(); const other=await key(second); known.set(other,second);
    if(other===target){matched.add(first);matched.add(second);}
    await expect(tiles.nth(first)).toHaveAttribute("aria-label",other===target?label:"Hidden memory card");
    if(other===target) await expect(tiles.nth(first)).toBeDisabled(); else await expect(tiles.nth(first)).toBeEnabled();
  }
  expect(matched.size).toBe(count);
  const images=board.locator("img");
  await expect(images).toHaveCount(count/2);
  for(const image of await images.all()){
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveAttribute("alt","");
    await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  }
  await page.getByRole("button",{name:"Next",exact:true}).click();
}
function imagePairs(cards:Record<string,{label:string;alt:string}>,...ids:string[]) {
  return Object.fromEntries(ids.map(id=>[cards[id].label,cards[id].alt]));
}
test("six topic cards preserve distinct child play and adult teaching actions",async({page,request})=>{
  await page.setViewportSize({width:390,height:850});
  await page.route("**/api/traffic/**",route=>route.fulfill({status:204}));
  await page.goto("/resources");
  const search=page.getByRole("searchbox",{name:"Search resources, topics or skills"});
  const terms:Record<Slug,string>={"school-things":"School Things",animals:"Animals","daily-routines":"Daily Routines","fruit-and-vegetables":"Market","clothes-for-the-weather":"Clothes for the Weather","around-town":"Around Town"};
  for(const [slug,term] of Object.entries(terms) as Array<[Slug,string]>){
    await search.fill(term);
    const tile=page.locator('[data-resource-topic="pack:'+slug+'"]');
    await expect(tile).toHaveCount(1);
    await expect(page.locator('[data-resource-topic="activity:'+slug+'"]')).toHaveCount(0);
    await expect(tile.getByRole("link",{name:/^Play .* online$/})).toHaveAttribute("href",href(slug));
    await expect(tile.getByRole("link",{name:/^View .* teaching pack$/})).toHaveAttribute("href","/resources/"+slug);
    await fits(page);
    const body=await (await request.get("/resources/"+slug)).text();
    expect(body).toContain('href="'+href(slug)+'"');
  }
  await search.fill("School Things");
  await page.locator('[data-resource-topic="pack:school-things"]').getByRole("link",{name:/^Play .* online$/}).click();
  await expect(page).toHaveURL(/\/free-english-games\?pack=school-things$/);
  await expect(page.getByRole("heading",{name:"School Things",exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/resources/);
});
test("school flashcards, two borrowing requests and response",async({page})=>{
  const done=await loadPack(page,"school-things");
  for(const [i,word] of ["school bag","rubber / eraser","pencil","ruler","notebook","book","pencil case","pen"].entries()){
    const front=page.getByRole("button",{name:/^Card front\./});
    await expect(front).toBeVisible();
    const next=page.getByRole("button",{name:i===7?"Finish":"Next",exact:true});
    await expect(next).toBeDisabled();
    await front.press("Enter");
    await expect(page.getByRole("button",{name:/^Card back\./})).toHaveAccessibleName(new RegExp(word,"i"));
    await next.click();
  }
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await sentence(page,["Can I","borrow","a ruler,","please?"]);
  await sentence(page,["Can I","borrow","an eraser,","please?"]);
  await quiz(page,"Yes, here you are.");
  await done();
  await page.getByRole("button",{name:"Play again"}).click();
  await expect(page.getByRole("button",{name:/^Card front\./})).toBeVisible();
  await page.getByRole("button",{name:"All games",exact:true}).click();
  await expect(page).toHaveURL(/\/free-english-games$/);
  await page.goBack();
  await expect(page.getByRole("heading",{name:"School Things",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:/^Card front\./})).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading",{name:"Pick a game"})).toBeVisible();
});
test("animals uses all eight source animals, without replacing Animal memory",async({page})=>{
  const done=await loadPack(page,"animals");
  await memory(page,{cat:"It says meow.",dog:"It can bark.",duck:"It has a flat bill and can swim.",hamster:"It has round cheeks."});
  await memory(page,{snake:"It has no legs.",lizard:"It has four short legs and a long tail.",lion:"It has a mane and can roar.",giraffe:"It has a very long neck."});
  await quiz(page,"giraffe");
  await done();
  await page.getByRole("button",{name:"Choose another game"}).click();
  await expect(page.getByRole("button",{name:"Play Animal memory",exact:true})).toBeVisible();
});
test("daily routines different correct orders and sentences",async({page})=>{
  const done=await loadPack(page,"daily-routines");
  await sentence(page,["wake up","brush my teeth","eat breakfast"]);
  await sentence(page,["wake up","eat breakfast","brush my teeth"]);
  await sentence(page,["I","get","dressed."]);
  await sentence(page,["I","go","to school."],true);
  await done();
});
test("market matching and original illustrated quantity challenge",async({page})=>{
  const done=await loadPack(page,"fruit-and-vegetables");
  await memory(page,imagePairs(market.cards,"apple","banana","orange"));
  await memory(page,imagePairs(market.cards,"carrot","tomato","potato"));
  const two=page.getByRole("button",{name:"two apples",exact:true});
  await expect(two.locator("img")).toHaveCount(2);
  for(const image of await two.locator("img").all()) await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  await page.getByRole("button",{name:"one apple",exact:true}).click();
  await expect(page.getByText("Look for two. Which pictures show apples?")).toBeVisible();
  await quiz(page,"two apples");
  await quiz(page,"three carrots");
  await quiz(page,"two tomatoes");
  await done();
});
for(const width of [390,1440]) test("clothes sorts by named purpose with room for other answers at "+width,async({page})=>{
  const done=await loadPack(page,"clothes-for-the-weather",width);
  await page.getByRole("button",{name:"warm jacket",exact:true}).press("Enter");
  await page.getByRole("button",{name:"Keep cool",exact:true}).press("Enter");
  await page.getByRole("button",{name:"Check",exact:true}).click();
  await expect(page.getByRole("status").filter({hasText:"Try the remaining clothes again."})).toBeVisible();
  await expect(page.getByRole("button",{name:"Keep cool",exact:true})).toBeVisible();
  for(const [item,target] of [["warm jacket","Keep warm"],["warm gloves","Keep warm"],["waterproof raincoat","Keep dry"],["waterproof rain boots","Keep dry"],["light shirt","Keep cool"],["light shorts","Keep cool"]]){
    await page.getByRole("button",{name:item,exact:true}).press("Enter");
    await page.getByRole("button",{name:new RegExp("^"+target)}).press("Enter");
  }
  await page.getByRole("button",{name:"Check",exact:true}).click();
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await quiz(page,"They keep feet dry.");
  await quiz(page,"They keep hands warm.");
  await quiz(page,"It feels light.");
  await done();
  await expect(page.getByText("Other", {exact:true})).toHaveCount(0);
  await expect(page.getByText("Choose any clothes that make sense.",{exact:false})).toBeVisible();
});
test("town location match, actual map, map text and oral practice",async({page})=>{
  const done=await loadPack(page,"around-town");
  await memory(page,imagePairs(town.cards,"library","park","school"));
  await memory(page,imagePairs(town.cards,"cafe","supermarket","hospital"));
  const map=page.locator('img[src="/resources/classroom-checks/around-town/town.svg"]');
  await expect(map).toBeVisible();
  await expect.poll(()=>map.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  await quiz(page,"park");
  await quiz(page,"hospital");
  await quiz(page,"park");
  await done();
  await expect(page.getByRole("img",{name:/Town map\. Top row/})).toBeVisible();
});
test("invalid or ambiguous deep links never open arbitrary content",async({page})=>{
  for(const query of ["pack=not-a-pack","pack=animals&pack=school-things","pack=https%3A%2F%2Fexample.com"]){
    await page.goto("/free-english-games?"+query);
    await expect(page.getByText("This game is not available. Choose a game below.")).toBeVisible();
    await expect(page.getByRole("button",{name:/^Play /})).toHaveCount(10);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href","https://weknowenglish.online/free-english-games");
  }
});
