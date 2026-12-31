import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { analyze, compare, stronglyConnected } from "./analyze.mjs";
import { exclusion } from "./source-scope.mjs";
const policy = JSON.parse(fs.readFileSync(new URL("./policy.json", import.meta.url), "utf8"));
const scan = files => ({ schemaVersion:1, ...analyze(Object.entries(files).map(([path,text])=>({path,text})), policy) });
const good = { "web/lib/example.ts": "export function answer(x:number) { return x+1; }" };
const baseline = scan(good);
const badComplexity = `export function overload(x:number) { ${Array.from({length:22},(_,i)=>`if(x===${i}) return ${i};`).join("\n")} return -1; }`;
const duplicate = `function first(x:number) { ${Array.from({length:24},(_,i)=>`x += ${i};`).join("\n")} return x; }`;
test("new complexity is reported and denied by delta; baseline remains nonblocking",()=>{
  const current=scan({...good,"web/lib/complex.ts":badComplexity});
  assert(current.findings.some(f=>f.rule==="complexity"));
  assert(compare(current,baseline).some(f=>f.key.startsWith("complexity|")));
  assert.deepEqual(compare(current,current),[]);
});
test("new exact function duplication is denied, spacing/comments do not conceal it",()=>{
  const current=scan({...good,"web/lib/a.ts":duplicate,"web/lib/b.ts":duplicate.replace("first","second").replace("return x;","/* comment */ return    x;")});
  assert(compare(current,baseline).some(f=>f.key.startsWith("duplication|")));
});
test("sub-threshold boilerplate and differently implemented functions do not duplicate",()=>{
  const current=scan({...good,"web/lib/a.ts":"export const one=()=>1; export const two=()=>1;"});
  assert(!current.findings.some(f=>f.rule==="duplication"));
});
test("direct client/server import, re-export and literal dynamic import are denied",()=>{
  for (const statement of ["import { read } from '../lib/server/read';", "export { read } from '../lib/server/read';", "const lazy=()=>import('../lib/server/read');"]) {
    const current=scan({"web/components/client.tsx":`'use client'; ${statement}`,"web/lib/server/read.ts":"export const read=()=>1;"});
    assert(compare(current,baseline).some(f=>f.key.startsWith("boundary|")),statement);
  }
});
test("teacher authoring cannot be imported by student playback",()=>{
  const current=scan({"packages/explore-hotspots-play/src/index.ts":"import '@wke/explore-hotspots-author';"});
  assert(current.findings.some(f=>f.rule==="boundary"));
});
test("bare Node builtins cannot bypass the client boundary",()=>{
  assert(scan({"web/components/client.tsx":"'use client'; import fs from 'fs';"}).findings.some(f=>f.rule==="boundary"));
});
test("erased type imports do not create runtime boundaries or runtime cycles",()=>{
  const current=scan({"web/components/client.tsx":"'use client'; import type { Record } from '../lib/server/model'; export const x=1;", "web/lib/server/model.ts":"import type { x } from '../../components/client'; export type Record=string;"});
  assert(!current.findings.some(f=>f.rule==="boundary" || f.rule==="cycle"));
  assert.equal(current.cyclesIncludingTypes.length,1);
});
test("server action imports with directive after a comment are permitted",()=>{
  const current=scan({"web/components/client.tsx":"'use client'; import { save } from '../lib/server/action';", "web/lib/server/action.ts":"// action\n'use server'; export async function save() {}"});
  assert(!current.findings.some(f=>f.rule==="boundary"));
});
test("new unsafe suppression denied; source examples in strings ignored",()=>{
  const current=scan({"web/lib/example.ts":"// @ts-ignore\nexport const x:any=1; // eslint-disable-line @typescript-eslint/no-explicit-any"});
  assert.equal(current.findings.filter(f=>f.rule==="suppression").length,2);
  assert(compare(current,baseline).some(f=>f.key.startsWith("suppression|")));
  const safe=scan({"web/lib/example.ts":"export const sample='// @ts-ignore';"});
  assert(!safe.findings.some(f=>f.rule==="suppression"));
});
test("new global lint disabling is denied and warning policy remains visible",()=>{
  const current=scan({"web/eslint.config.mjs":"export default [{rules:{'@typescript-eslint/no-explicit-any':'off', 'prefer-const':'warn'}}];"});
  assert(compare(current,baseline).some(f=>f.key.startsWith("lint-rule-disabled|")));
  assert(current.inventory.lintOverrides.some(f=>f.level==="warn"));
});
test("comments, line moves and small harmless refactors preserve delta identity",()=>{
  const original=scan({"web/lib/example.ts":badComplexity});
  const current=scan({"web/lib/example.ts":"// explanation\n\n"+badComplexity.replace("return -1;","return (-1);")});
  assert.deepEqual(compare(current,original),[]);
});
test("fixtures, generated files, declarations and data excluded, executable source included",()=>{
  for (const path of ["web/lib/generated/rows.ts","web/lib/types.d.ts","web/lib/test/helper.ts","web/lib/__fixtures__/bad.ts","web/lib/x.test.ts"]) {
    assert(exclusion(path));
    assert.equal(scan({[path]:badComplexity}).findings.length,0,path);
  }
  assert.equal(exclusion("web/lib/curriculum/model.ts"),null);
  assert.equal(exclusion("web/lib/data/admin-users.ts"),null);
  assert.equal(exclusion("web/lib/hotspots/fixtures/libraryStarters.ts"),null);
  assert.equal(exclusion("packages/explore-hotspots-play/src/index.ts"),null);
});
test("cycles include indirect dependencies; single direction is harmless",()=>{
  assert.deepEqual(stronglyConnected(new Map([["a",new Set(["b"])],["b",new Set(["c"])],["c",new Set(["a"])]])),[["a","b","c"]]);
  assert.deepEqual(stronglyConnected(new Map([["a",new Set(["b"])],["b",new Set()]])),[]);
});
test("unresolved nonliteral imports are visible without leaking their expression",()=>{
  const current=scan({"web/lib/example.ts":"const mod=import(process.env.PRIVATE_PATH);"});
  assert(current.findings.some(f=>f.rule==="unresolved-dynamic-import"));
  assert(!JSON.stringify(current.findings).includes("PRIVATE_PATH"));
});
const metric = pct => Object.fromEntries(["statements","branches","functions","lines"].map(name=>[name,{total:100,covered:pct,pct}]));
const covered = pct => ({...baseline,coverage:{ total:metric(pct),areas:{"web/lib/example":metric(pct)},files:{"web/lib/example.ts":metric(pct)} }});
test("actual branch percentage regression and missing required coverage are denied",()=>{
  const before=covered(80), after=covered(80);
  after.coverage.areas["web/lib/example"].branches.pct=70;
  assert(compare(after,before).some(f=>f.kind==="coverage" && f.metric==="branches"));
  assert(compare(baseline,before,{requireCoverage:true}).some(f=>f.kind==="coverage-missing"));
});
test("per-file loss cannot be concealed by aggregate improvement",()=>{
  const before=covered(80), after=covered(90);
  after.coverage.files["web/lib/example.ts"].branches.pct=60;
  assert(compare(after,before).some(f=>f.kind==="coverage-file"));
});
test("new uncovered areas cannot bypass total coverage and removed areas are permitted",()=>{
  const before=covered(80), after=covered(80);
  after.coverage.total=metric(70);
  assert(compare(after,before).some(f=>f.kind==="coverage" && f.area==="TOTAL"));
  const deleted=covered(80);
  deleted.coverage.areas={}; deleted.coverage.files={}; deleted.inventory={...deleted.inventory,eligible:[]};
  assert.deepEqual(compare(deleted,before),[]);
});
test("deleting an executable file is distinct from missing eligible coverage",()=>{
  const before=covered(80), after=covered(80);
  after.coverage.files={};
  assert(compare(after,before).some(f=>f.kind==="coverage-file-missing"));
  after.inventory={...after.inventory,eligible:[]};
  assert(!compare(after,before).some(f=>f.kind==="coverage-file-missing"));
});
test("changed-path filter ignores unrelated debt but includes cycle participants",()=>{
  const current=scan({...good,"web/lib/complex.ts":badComplexity});
  assert.deepEqual(compare(current,baseline,{changedPaths:new Set(["web/lib/example.ts"])}),[]);
  assert(compare(current,baseline,{changedPaths:new Set(["web/lib/complex.ts"])}).length>0);
});
test("export uses through alias and re-export are consumers; candidates never block",()=>{
  const current=scan({"web/lib/example.ts":"export const answer=1;","web/lib/use.ts":"export { answer as result } from '@/lib/example';"});
  assert(!current.unusedExportCandidates.some(f=>f.path==="web/lib/example.ts"));
  assert.deepEqual(compare(current,baseline),[]);
});
test("framework exports and default imports do not create known unused-export false alarms",()=>{
  const current=scan({"web/app/page.tsx":"export default function Page() { return null; } export const metadata={}; export function unusedHelper() {}", "web/lib/view.ts":"export default function View() {}", "web/lib/use.ts":"import View from './view';"});
  assert(!current.unusedExportCandidates.some(f=>f.name==="default" || f.name==="metadata"));
  assert(current.unusedExportCandidates.some(f=>f.name==="unusedHelper"));
});
test("require.resolve and implicit tool/type consumers reduce dependency false alarms",()=>{
  const current=analyze([{path:"web/scripts/tool.mjs",text:"require.resolve('native-tool/bin');"},{path:"web/vitest.config.mts",text:"export default {test:{coverage:{provider:'v8'}}};"}],policy,{"web/package.json":{devDependencies:{"native-tool":"1.0.0","@types/react":"1.0.0","@vitest/coverage-v8":"3.2.7","unused-tool":"1.0.0"}}});
  assert.deepEqual(current.dependencyCandidates.map(f=>f.name),["unused-tool"]);
  assert.equal(current.implicitDependencies.length,2);
});
test("measured V8 branch regression in disposable source is denied", {timeout:180000}, ()=>{
  const web=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
  // Keep synthetic TS/config files outside the web lint/typecheck roots.
  const fixtureParent=path.resolve(web,"../.local-checks/quality-fixtures");
  fs.mkdirSync(fixtureParent,{recursive:true});
  const fixture=fs.mkdtempSync(path.join(fixtureParent,"coverage-"));
  fs.writeFileSync(path.join(fixture,"sample.ts"),"export function classify(n:number) { if(n>0) return 'positive'; return 'other'; }\n");
  const config={root:fixture,test:{include:["sample.test.ts"],coverage:{provider:"v8",all:true,include:["sample.ts"],reporter:["json-summary"],reportsDirectory:path.join(fixture,"coverage")}}};
  fs.writeFileSync(path.join(fixture,"vitest.config.mjs"),`export default ${JSON.stringify(config)};`);
  function measure(both) {
    fs.writeFileSync(path.join(fixture,"sample.test.ts"),`import {test,expect} from 'vitest'; import {classify} from './sample'; test('classification',()=>{expect(classify(1)).toBe('positive');${both?"expect(classify(0)).toBe('other');":""}});`);
    const result=spawnSync(process.execPath,[path.resolve(web,"../node_modules/vitest/vitest.mjs"),"run","--config",path.join(fixture,"vitest.config.mjs"),"--coverage"],{cwd:web,encoding:"utf8",timeout:80000,maxBuffer:2*1024*1024,env:{...process.env,CI:"true"}});
    assert.equal(result.status,0,`Disposable coverage run failed (${result.error?.code || result.status}); see local fixture config.`);
    return JSON.parse(fs.readFileSync(path.join(fixture,"coverage/coverage-summary.json"),"utf8")).total;
  }
  const before=measure(true), after=measure(false);
  assert(after.branches.pct<before.branches.pct);
  const wrap=total=>({...baseline,coverage:{total,areas:{fixture:total},files:{"web/lib/example.ts":total}}});
  assert(compare(wrap(after),wrap(before)).some(f=>f.kind==="coverage" && f.metric==="branches"));
  fs.writeFileSync(path.join(fixture,"measured-delta.json"),JSON.stringify({before,after}));
});
