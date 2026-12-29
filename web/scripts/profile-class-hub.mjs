/** Production-mode route-isolated profile using the actual application components, root, secure shell and proxy.
 * No presentation replacements or hosted services. Run from web.
 */
import http from "node:http";
import {spawn,spawnSync} from "node:child_process";
import {mkdirSync,writeFileSync,createWriteStream,existsSync,symlinkSync,statfsSync,readFileSync} from "node:fs";
import path from "node:path";
import {freemem} from "node:os";
import {chromium} from "@playwright/test";
const webRoot=process.cwd(), repoRoot=path.dirname(webRoot);
const phase=process.env.WKE_NAV_PHASE||"class-hub-baseline";
const n=Number(process.env.WKE_NAV_SAMPLES||5), readMs=35, appPort=3197, dbPort=4197, origin=`http://127.0.0.1:${appPort}`;
if(!/^[a-z0-9_-]+$/i.test(phase)||!Number.isInteger(n)||n<1||n>20)throw new Error("Invalid fixture parameters");
const disk=statfsSync(webRoot);
if(disk.bavail*disk.bsize<2_000_000_000||freemem()<3_000_000_000)throw new Error("Insufficient disk or RAM");
const output=path.resolve("tmp/navigation-qa",phase), entry=path.resolve(repoRoot,".local-checks/class-hub-profile",phase);
mkdirSync(output,{recursive:true});mkdirSync(entry,{recursive:true});
const write=(name,value)=>{const target=path.join(entry,name);mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,value)};
const root=webRoot.replaceAll("\\","/"), repo=repoRoot.replaceAll("\\","/");
write("package.json",JSON.stringify({private:true,dependencies:{next:"16.5.1",react:"19.2.4","react-dom":"19.2.4"}}));
write("tsconfig.json",JSON.stringify({compilerOptions:{target:"ES2017",lib:["dom","esnext"],module:"esnext",moduleResolution:"bundler",jsx:"react-jsx",esModuleInterop:true,skipLibCheck:true,paths:{"@/*":[root+"/*"],"@wke/explore-hotspots-author":[repo+"/packages/explore-hotspots-author/src/index.ts"],"@wke/explore-hotspots-play":[repo+"/packages/explore-hotspots-play/src/index.ts"]}},include:["**/*.ts","**/*.tsx"]}));
write("next.config.mjs",`import {writeFileSync} from "node:fs"; export default {devIndicators:false,typescript:{ignoreBuildErrors:true},experimental:{cpus:1},outputFileTracingRoot:${JSON.stringify(repoRoot)},transpilePackages:["@wke/explore-hotspots-play","@wke/explore-hotspots-author"],webpack(config,{isServer}){config.resolve.alias={...config.resolve.alias,"@":${JSON.stringify(root)},"@wke/explore-hotspots-play":${JSON.stringify(repo+"/packages/explore-hotspots-play/src/index.ts")},"@wke/explore-hotspots-author":${JSON.stringify(repo+"/packages/explore-hotspots-author/src/index.ts")},"onnxruntime-node$":false};if(!isServer)config.plugins.push({apply(compiler){compiler.hooks.done.tap("WKEProfileChunks",stats=>writeFileSync(${JSON.stringify(path.join(output,"client-chunks.json"))},JSON.stringify(stats.toJson({all:false,chunks:true,chunkModules:true,modules:true,nestedModules:true,ids:true,assets:true,entrypoints:true}),null,2)))}});return config;}};`);
write("postcss.config.cjs",`module.exports={plugins:{"@tailwindcss/postcss":{}}};`);
write("app/layout.tsx",`export {default,metadata} from ${JSON.stringify(root+"/app/layout.tsx")};`);
write("app/teacher/layout.tsx",`export {default,dynamic} from ${JSON.stringify(root+"/app/teacher/(secure)/layout.tsx")};`);
for(const [dest,source] of Object.entries({"":"page.tsx","classes":"classes/page.tsx","classes/[classId]":"classes/[classId]/page.tsx"}))write(`app/teacher/${dest?dest+"/":""}page.tsx`,`export {default} from ${JSON.stringify(root+"/app/teacher/(secure)/"+source)};`);
write("app/api/runtime-config/route.ts",`export {GET,dynamic} from ${JSON.stringify(root+"/app/api/runtime-config/route.ts")};`);
write("proxy.ts",`export {proxy} from ${JSON.stringify(root+"/proxy.ts")}; export const config={matcher:["/teacher/:path*"]};`);
if(!existsSync(path.join(entry,"node_modules")))symlinkSync(path.join(webRoot,"node_modules"),path.join(entry,"node_modules"),"junction");
if(!existsSync(path.join(entry,"public")))symlinkSync(path.join(webRoot,"public"),path.join(entry,"public"),"junction");
const teacher = { id: "11111111-1111-4111-8111-111111111111", email: "teacher-a@example.test", aud: "authenticated", role: "authenticated", app_metadata: { role: "teacher", teacher_tier: "plus", teacher_access_status: "approved" }, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
const classId = "22222222-2222-4222-8222-222222222222";
const revision = 1;
let reads = [];
const classRows = () => [0, 1].map(i => ({ id: i ? "33333333-3333-4333-8333-333333333333" : classId, teacher_id: teacher.id, title: `Fixture class ${i + 1} revision ${revision}`, join_code: `LOCAL${i}`, class_kind: "regular", archived_at: null, created_at: "2026-01-01", updated_at: "2026-12-01", class_enrollments: [{ count: 30 }], student_tab_schedule_enabled: true, student_tab_noticeboard_enabled: true, student_tab_materials_enabled: true }));
function rows(url) {
  const table = url.pathname.split("/").pop();
  switch (table) {
    case "teacher_classes": return classRows().filter(row => !url.searchParams.has("id") || url.searchParams.get("id") === `eq.${row.id}`);
    case "class_enrollments": return Array.from({ length: 30 }, (_, i) => ({ class_id: classId, student_id: `student-${i}`, enrolled_at: "2026-12-01" }));
    case "student_profiles": return Array.from({ length: 30 }, (_, i) => ({ user_id: `student-${i}`, username: `learner${i}`, display_name: `Learner ${i}`, learning_band: "primary" }));
    case "teacher_word_packs": return [{ id: "pack", title: "Food words", portal: "primary", word_ids: ["apple"], class_id: classId, updated_at: "2026-12-01", archived_at: null }];
    case "teacher_pack_quizzes": return [{ id: "quiz", title: "Food quiz", pack_id: "pack", questions: [{}], archived_at: null }];
    case "teacher_pack_flashcard_sets": return [{ id: "cards", title: "Food cards", pack_id: "pack", cards: [{}], archived_at: null }];
    case "studio_activities": return Array.from({ length: 60 }, (_, i) => ({ id: `activity-${i}`, teacher_id: teacher.id, title: `Activity ${i}`, format: "vocabulary_list", source: { entryCount: 5 }, created_at: "2026-01-01", updated_at: "2026-12-01" }));
    case "teacher_spaces": return [];
    case "class_homework": return Array.from({ length: 6 }, (_, i) => ({ id: `hw-${i}`, class_id: classId, teacher_id: teacher.id, title: `Homework ${i}`, status: "assigned", instructions: "Practise food words", payload: { type: "pack_quiz", quizId: "quiz", quizTitle: "Food", questionCount: 1 } }));
    case "class_homework_completions": return Array.from({ length: 15 }, (_, i) => ({ homework_id: "hw-0", student_id: `student-${i}`, finished_at: "2026-12-01", questions_total: 1 }));
    case "class_lessons": return [{ id: "lesson", class_id: classId, teacher_id: teacher.id, title: "At the market", status: "ready" }];
    case "class_lesson_steps": return [{ id: "step", lesson_id: "lesson", position: 0, kind: "custom", title: "Role-play", phase: "custom", duration_minutes: 10, teacher_action: "Model", student_action: "Practise", config: {} }];
    case "curriculum_maps": return [{ id: "44444444-4444-4444-8444-444444444444", teacher_id: teacher.id, revision: 1, archived: false, updated_at: "2026-12-01", document: { version: 1, title: "Primary English", audience: "", gradeRange: "", cefr: "A1", outcomes: "", entryExpectations: "", objectives: [], targets: [], units: [{ id: "55555555-5555-4555-8555-555555555555", title: "Food", outcome: "Ask about food", archived: false, lessons: [{ id: "66666666-6666-4666-8666-666666666666", title: "At the market", archived: false, durationMinutes: 45, objectiveIds: [], targetLanguage: "", skills: [], prerequisites: [], support: "", extension: "", teacherTask: "", targets: [], resources: [] }] }] } }];
    default: return [];
  }
}
const backend = http.createServer(async (request, response) => {
  if (request.method === "OPTIONS") { response.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }); response.end(); return; }
  if (request.method !== "GET" && request.method !== "HEAD") { response.writeHead(405); response.end("Local fixture is read-only"); return; }
  const url = new URL(request.url, `http://127.0.0.1:${dbPort}`);
  reads.push({ path: url.pathname, query: url.search, at: Date.now() });
  await new Promise(resolve => setTimeout(resolve, readMs));
  let data = url.pathname === "/auth/v1/user" ? teacher : rows(url);
  if (request.headers.accept?.includes("application/vnd.pgrst.object+json")) data = data[0] || null;
  response.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Content-Range": `0-29/30` });
  response.end(request.method === "HEAD" ? "" : JSON.stringify(data));
});
await new Promise(resolve => backend.listen(dbPort, "127.0.0.1", resolve));
const log=createWriteStream(path.join(output,"server.log"));
const env={...process.env,NODE_ENV:"production",NEXT_TELEMETRY_DISABLED:"1",SUPABASE_URL:`http://127.0.0.1:${dbPort}`,NEXT_PUBLIC_SUPABASE_URL:`http://127.0.0.1:${dbPort}`,SUPABASE_ANON_KEY:"local-fixture-only",NEXT_PUBLIC_SUPABASE_ANON_KEY:"local-fixture-only",SUPABASE_SERVICE_ROLE_KEY:"",APP_ORIGIN:origin,NEXT_PUBLIC_APP_ORIGIN:origin};
let app,build,browser; const results=process.argv.includes("--tabs-only")&&existsSync(path.join(output,"profile.json"))?JSON.parse(readFileSync(path.join(output,"profile.json"),"utf8")).results:[],errors=[],tabChecks=[];
const tokenPart = value => Buffer.from(JSON.stringify(value)).toString("base64url");
const accessToken = `${tokenPart({ alg: "HS256", typ: "JWT" })}.${tokenPart({ sub: teacher.id, exp: Math.floor(Date.now() / 1000) + 86400, aud: "authenticated", role: "authenticated" })}.${Buffer.from("local-fixture-signature").toString("base64url")}`;
const cookie = `base64-${Buffer.from(JSON.stringify({ access_token: accessToken, refresh_token: "fixture", expires_at: Math.floor(Date.now() / 1000) + 86400, expires_in: 86400, token_type: "bearer", user: teacher })).toString("base64url")}`;
const hub=`/teacher/classes/${classId}`, desk="/teacher";
const stop=proc=>{if(proc?.pid&&proc.exitCode===null){if(process.platform==="win32")spawnSync("taskkill",["/PID",String(proc.pid),"/T","/F"],{windowsHide:true});else proc.kill("SIGTERM")}};
function save(){writeFileSync(path.join(output,"profile.json"),JSON.stringify({phase,n,results,errors,tabChecks},null,2))}
async function makeContext(mobile){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:1000},isMobile:mobile,hasTouch:mobile});
 await context.addCookies([{name:"sb-127-auth-token",value:cookie,url:origin}]);
 await context.addInitScript(()=>{window.__wkeLongTasks=[];try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__wkeLongTasks.push({start:e.startTime,duration:e.duration})}).observe({type:"longtask",buffered:true})}catch{};Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async()=>{window.__fixtureCopy=true}}})});
 await context.route("**/*",route=>{const request=route.request(),url=new URL(request.url());if(![origin,`http://127.0.0.1:${dbPort}`].includes(url.origin))return route.abort();if(url.pathname.startsWith("/api/traffic")||url.pathname.startsWith("/api/analytics")||!["GET","HEAD"].includes(request.method()))return route.fulfill({status:204});if(/^\/api\/virtual-classroom\/class\/[^/]+\/live-state$/.test(url.pathname))return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({phase:"none",kind:null,sessionId:null,joinCode:null})});return route.continue()});
 const page=await context.newPage();page.on("pageerror",err=>errors.push(err.message));
 const cdp=await context.newCDPSession(page);await cdp.send("Network.enable");await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:100,downloadThroughput:1250000,uploadThroughput:625000});await cdp.send("Emulation.setCPUThrottlingRate",{rate:mobile?4:1});
 const net=new Map();let capture=false;const chunks=[];
 cdp.on("Network.requestWillBeSent",e=>{if(capture)net.set(e.requestId,{url:e.request.url,type:e.type})});
 cdp.on("Network.responseReceived",e=>{const row=net.get(e.requestId);if(row){row.type=e.type;row.mime=e.response.mimeType;row.cache=e.response.fromDiskCache||e.response.fromServiceWorker}});
 cdp.on("Network.loadingFinished",e=>{const row=net.get(e.requestId);if(row)chunks.push({...row,bytes:e.encodedDataLength})});
 return {context,page,start:()=>{capture=true;net.clear();chunks.length=0},finish:()=>{capture=false;return [...chunks]}};
}
async function readyHub(page,start){
 await page.locator("[data-class-hub] h1").filter({hasText:"Fixture class 1"}).waitFor({timeout:120000});
 const visible=performance.now()-start;
 const button=page.getByRole("button",{name:/Copy join link for class code|Join link copied/});
 const deadline=Date.now()+20000;
 while(Date.now()<deadline){await button.click({timeout:5000});try{await page.getByRole("button",{name:"Join link copied"}).waitFor({timeout:250});break}catch{}}
 await page.getByRole("button",{name:"Join link copied"}).waitFor({timeout:5000});
 return {visibleMs:Math.round(visible),usableMs:Math.round(performance.now()-start)};
}
async function readyDesk(page){await page.waitForURL(origin+desk);await page.getByRole("heading",{name:/Teaching desk/i}).first().waitFor({timeout:120000});await page.waitForFunction(()=>!document.querySelector('[data-teacher-content] [aria-busy="true"]'))}
async function measure(mobile,kind){
 const c=await makeContext(mobile),{page}=c;
 try{
  if(kind==="warm"){await page.goto(origin+desk,{waitUntil:"domcontentloaded",timeout:120000});await readyDesk(page);await page.waitForTimeout(200)}
  const browserStart=kind==="warm"?await page.evaluate(()=>performance.now()):0;
  c.start();reads=[];const start=performance.now();
  if(kind==="cold")await page.goto(origin+hub,{waitUntil:"domcontentloaded",timeout:120000});
  else{const link=page.locator(`a[href="${hub}"]:visible`).first();if(!(await link.count()))throw new Error("Desk lacks actual class link");await link.click()}
  const timing=await readyHub(page,start);
  const readyAt=await page.evaluate(()=>performance.now());await page.waitForTimeout(350);
  const metrics=await page.evaluate(({from,to})=>({longTasks:window.__wkeLongTasks.filter(t=>t.start>=from&&t.start<=to),entries:performance.getEntriesByType("resource").filter(r=>r.startTime>=from&&r.startTime<=to).map(r=>({url:r.name,transfer:r.transferSize,decoded:r.decodedBodySize,duration:r.duration,initiator:r.initiatorType}))}),{from:browserStart,to:readyAt});
  const network=c.finish();const scripts=network.filter(r=>r.type==="Script");
  const result={device:mobile?"mobile":"desktop",kind,...timing,backendReads:reads.length,scriptBytes:scripts.reduce((s,r)=>s+r.bytes,0),scriptFiles:scripts.length,scripts,metrics};
  if(kind==="warm"){const backStart=performance.now();await page.goBack({waitUntil:"domcontentloaded"});await readyDesk(page);result.backMs=Math.round(performance.now()-backStart)}
  results.push(result);save();console.log(JSON.stringify({device:result.device,kind,visible:result.visibleMs,usable:result.usableMs,scriptBytes:result.scriptBytes,scriptFiles:result.scriptFiles,longTasks:metrics.longTasks.length,back:result.backMs}));
 }finally{await c.context.close()}
}
async function verifyTabs(mobile){
 const c=await makeContext(mobile),{page}=c;
 try{
  await page.goto(origin+hub,{waitUntil:"domcontentloaded",timeout:120000});
  await readyHub(page,performance.now());
  let started=performance.now();await page.getByRole("link",{name:"Lessons",exact:true}).click();
  await page.getByRole("button",{name:"New standalone lesson"}).waitFor({timeout:30000});
  const lessonsMs=Math.round(performance.now()-started);
  await page.getByRole("button",{name:/At the market/}).first().click();
  const lessonTitle=page.getByLabel("Lesson title",{exact:true});await lessonTitle.waitFor({timeout:30000});
  await lessonTitle.fill("UNSAVED FIXTURE LESSON");
  await page.goBack();await page.getByRole("button",{name:"New standalone lesson"}).waitFor();
  await page.goForward();await lessonTitle.waitFor();
  if(await lessonTitle.inputValue()!=="UNSAVED FIXTURE LESSON")throw new Error("Lesson draft lost after Back/Forward");
  await page.goBack();await page.getByRole("button",{name:"New standalone lesson"}).waitFor();
  await page.goBack();await page.getByRole("link",{name:"Homework",exact:true}).waitFor();
  started=performance.now();await page.getByRole("link",{name:"Homework",exact:true}).click();
  await page.getByRole("heading",{name:"Assignments",exact:true}).waitFor({timeout:30000});
  const homeworkMs=Math.round(performance.now()-started);
  await page.getByRole("button",{name:/Homework 0/}).first().click();
  const workTitle=page.locator("[data-work-editor]").getByLabel("Title",{exact:true});await workTitle.waitFor();
  await workTitle.fill("UNSAVED FIXTURE HOMEWORK");
  await page.getByRole("button",{name:"Roster",exact:true}).click();
  await page.getByRole("heading",{name:"Roster",exact:true}).waitFor();
  await page.getByRole("button",{name:"Homework",exact:true}).click();await workTitle.waitFor();
  if(await workTitle.inputValue()!=="UNSAVED FIXTURE HOMEWORK")throw new Error("Homework draft lost after Roster switch");
  await page.goBack();await page.getByRole("heading",{name:"Roster",exact:true}).waitFor();await page.goForward();await workTitle.waitFor();
  if(await workTitle.inputValue()!=="UNSAVED FIXTURE HOMEWORK")throw new Error("Homework draft lost after Back/Forward");
  await page.goto(origin+hub+"?tab=lesson&lessonId=lesson",{waitUntil:"domcontentloaded"});await page.getByLabel("Lesson title",{exact:true}).waitFor();
  await page.goto(origin+hub+"?tab=students&view=homework",{waitUntil:"domcontentloaded"});await page.getByRole("heading",{name:"Assignments",exact:true}).waitFor();
  tabChecks.push({device:mobile?"mobile":"desktop",lessonsMs,homeworkMs,lessonDraft:true,homeworkDraft:true,deepLinks:true});save();
  console.log("TAB CHECK "+JSON.stringify(tabChecks.at(-1)));
 }catch(error){await page.screenshot({path:path.join(output,`tab-failure-${mobile?"mobile":"desktop"}.png`),fullPage:true}).catch(()=>{});throw error}finally{await c.context.close()}
}
try{
 if(!process.argv.includes("--reuse-build")){
 console.log("Building actual route components (production webpack; single worker)");
 build=spawn(process.execPath,[path.join(webRoot,"node_modules/next/dist/bin/next"),"build","--webpack"],{cwd:entry,env,stdio:["ignore","pipe","pipe"],windowsHide:true});
 build.stdout.pipe(log,{end:false});build.stderr.pipe(log,{end:false});
 if(await new Promise((resolve,reject)=>{build.on("exit",resolve);build.on("error",reject)})!==0)throw new Error("Route build failed: "+output);
 } else if(!existsSync(path.join(entry,".next","BUILD_ID")))throw new Error("No completed local build");
 app=spawn(process.execPath,[path.join(webRoot,"node_modules/next/dist/bin/next"),"start","--hostname","127.0.0.1","--port",String(appPort)],{cwd:entry,env,stdio:["ignore","pipe","pipe"],windowsHide:true});
 app.stdout.pipe(log,{end:false});app.stderr.pipe(log,{end:false});
 for(let i=0;i<120;i++){try{if((await fetch(origin+"/api/runtime-config")).ok)break}catch{};if(app.exitCode!==null)throw new Error("App exited");await new Promise(r=>setTimeout(r,1000))}
 browser=await chromium.launch({channel:"msedge",headless:true});
 if(!process.argv.includes("--tabs-only"))for(const mobile of [false,true])for(const kind of ["cold","warm"])for(let i=0;i<n;i++)await measure(mobile,kind);
 for(const mobile of [false,true])await verifyTabs(mobile);
 save();console.log("Completed "+results.length+" profiles; errors "+errors.length)
}finally{save();await browser?.close();stop(app);stop(build);backend.close();log.end()}
