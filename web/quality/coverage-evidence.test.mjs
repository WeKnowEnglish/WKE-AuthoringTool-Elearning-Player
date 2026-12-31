import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { coverageInputs, sha256, sanitizeTests, testResultErrors, evidenceErrors } from "./coverage-evidence.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
function fixture() {
  const parent=path.join(repo,".local-checks/quality-fixtures"); fs.mkdirSync(parent,{recursive:true});
  const root=fs.mkdtempSync(path.join(parent,"evidence-"));
  const write=(name,text)=>{ const file=path.join(root,name); fs.mkdirSync(path.dirname(file),{recursive:true}); fs.writeFileSync(file,text); };
  write("web/lib/example.ts","export const answer=()=>1;\n");
  write("web/lib/example.test.ts","test('answer',()=>expect(answer()).toBe(1));\n");
  write("web/lib/__fixtures__/input.json",'{"answer":1}');
  write("web/vitest.quality.config.mts","export default {test:{include:['lib/**/*.test.ts']}};");
  write("package-lock.json",'{"lockfileVersion":3}');
  write("release-notes.md","Prose does not affect this fixture suite.");
  write("web/.env.local","synthetic-not-a-real-secret");
  execFileSync("git",["init","--quiet"],{cwd:root});
  execFileSync("git",["-c","core.autocrlf=false","add","."],{cwd:root});
  const metric={total:1,covered:1,skipped:0,pct:100};
  const data=Object.fromEntries(["statements","branches","functions","lines"].map(key=>[key,{...metric}]));
  const summary={value:{total:structuredClone(data),"web/lib/example.ts":structuredClone(data)}};
  summary.bytes=Buffer.from(JSON.stringify(summary.value));
  const raw={success:true,numTotalTests:1,numPassedTests:1,numFailedTests:0,numPendingTests:0,numTodoTests:0,numTotalTestSuites:1,numPassedTestSuites:1,numFailedTestSuites:0,numPendingTestSuites:0,testResults:[{name:path.join(root,"web/lib/example.test.ts"),status:"passed",assertionResults:[{status:"passed"}]}]};
  const tests=sanitizeTests(raw,root), testSummary={value:tests,bytes:Buffer.from(JSON.stringify(tests))};
  const inputs=coverageInputs(root);
  const evidence={schemaVersion:2,inputContractVersion:inputs.version,inputsDigest:inputs.digest,finishedInputsDigest:inputs.digest,inputFiles:inputs.files,inputsUnchanged:true,sourceDigest:"application-unchanged",sourceUnchanged:true,summarySha256:sha256(summary.bytes),testsSha256:sha256(testSummary.bytes),tests,exitCode:0,timedOut:false,runtime:{node:process.version,platform:process.platform,arch:process.arch}};
  const context=()=>({evidence,summary,testSummary,currentInputs:coverageInputs(root),sourceDigest:"application-unchanged",eligible:["web/lib/example.ts"]});
  return {root,write,raw,evidence,summary,testSummary,context};
}

test("fresh bound evidence with reconciled real result shape is accepted",()=>{
  const f=fixture(); assert.deepEqual(evidenceErrors(f.context()),[]);
});
for (const [label,file,text] of [
  ["weakened test only","web/lib/example.test.ts","test('answer',()=>expect(true).toBe(true));"],
  ["removed test only","web/lib/example.test.ts",null],
  ["test config only","web/vitest.quality.config.mts","export default {test:{exclude:['**/*']}};"],
  ["dependency lock only","package-lock.json",'{"lockfileVersion":2}'],
  ["test fixture only","web/lib/__fixtures__/input.json",'{"answer":2}'],
]) test(`stale evidence after ${label} is denied with unchanged app digest`,()=>{
  const f=fixture(); if(text===null) fs.unlinkSync(path.join(f.root,file)); else f.write(file,text);
  assert(evidenceErrors(f.context()).includes("stale-or-changed-coverage-inputs"));
});
test("ordinary unreferenced prose edits do not invalidate coverage",()=>{
  const f=fixture(); f.write("release-notes.md","Updated prose only."); assert.deepEqual(evidenceErrors(f.context()),[]);
});
test("referenced prose and markdown fixtures are test inputs",()=>{
  const f=fixture(); f.write("web/lib/example.test.ts","readFileSync('release-notes.md');");
  const before=coverageInputs(f.root).digest; f.write("release-notes.md","Changed dependency.");
  assert.notEqual(coverageInputs(f.root).digest,before);
});
test("swapped summary bytes fail even when counters remain valid",()=>{
  const f=fixture(); f.summary.bytes=Buffer.from(JSON.stringify(f.summary.value,null,2));
  assert(evidenceErrors(f.context()).includes("missing-or-swapped-coverage-summary"));
});
test("missing digest, changed-during-run marker and legacy evidence fail closed",()=>{
  for(const key of ["inputsDigest","finishedInputsDigest","summarySha256","testsSha256"]){
    const f=fixture(); delete f.evidence[key]; assert(evidenceErrors(f.context()).length>0,key);
  }
  const f=fixture(); f.evidence.inputsUnchanged=false; assert(evidenceErrors(f.context()).length>0);
  f.evidence.schemaVersion=1; assert(evidenceErrors(f.context()).includes("missing-or-legacy-coverage-evidence"));
});
test("exit zero cannot substitute for missing JSON or invalid/failed test counters",()=>{
  assert.deepEqual(testResultErrors(sanitizeTests(null,".")),["missing-test-results"]);
  const f=fixture();
  for(const mutate of [s=>{s.success=false;},s=>{delete s.numPassedTests;},s=>{s.numTotalTests=2;},s=>{s.numFailedTests=1;},s=>{s.fileResults=[];},s=>{s.fileResults[0].passed=0;},s=>{s.numTotalTests=0;s.numPassedTests=0;}]){
    const stats=structuredClone(f.testSummary.value); mutate(stats); assert(testResultErrors(stats).length>0);
  }
  f.testSummary={value:null,bytes:null};
  assert(evidenceErrors({...f.context(),testSummary:f.testSummary}).includes("missing-or-swapped-test-results"));
});
test("swapped test summaries, partial coverage and failed process are denied",()=>{
  const f=fixture(); f.testSummary.bytes=Buffer.from("{}"); assert(evidenceErrors(f.context()).includes("missing-or-swapped-test-results"));
  const g=fixture(); assert(evidenceErrors({...g.context(),eligible:["web/lib/missing.ts"]}).includes("partial-coverage"));
  g.evidence.exitCode=1; assert(evidenceErrors(g.context()).includes("unsuccessful-coverage-command"));
});
