import fs from "node:fs";
import path from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { exclusion } from "./source-scope.mjs";
import { coverageInputs, sha256, readJson, sanitizeTests, evidenceErrors } from "./coverage-evidence.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const web = path.join(root, "web"), out = path.join(web, ".quality-artifacts");
const digest = () => {
  const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(p => p && exclusion(p) === null && fs.existsSync(path.join(root, p))).sort((a,b) => a.localeCompare(b));
  const hash = text => createHash("sha256").update(text).digest("hex").slice(0,20);
  return hash(files.map(p => `${p}\0${hash(fs.readFileSync(path.join(root,p),"utf8"))}`).join("\n"));
};
fs.mkdirSync(path.join(out, "private"), { recursive: true });
for (const file of ["coverage-summary.json","coverage-tests-summary.json","coverage-evidence.json","coverage/coverage-summary.json","private/coverage-tests.json"]) fs.rmSync(path.join(out,file),{force:true});
const before = digest(), inputsBefore = coverageInputs(root), startedSha = execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim(), start = performance.now();
// Deliberately do not load dotenv or pass service credentials/acceptance switches.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(path|systemroot|windir|temp|tmp|comspec|pathext|appdata|localappdata|programfiles|programfiles\(x86\)|userprofile|homedrive|homepath|processor_architecture|number_of_processors)$/i.test(key)));
Object.assign(env, { CI: "true", NO_COLOR: "1", NEXT_TELEMETRY_DISABLED: "1" });
const result = spawnSync(process.execPath, [path.join(root,"node_modules/vitest/vitest.mjs"), "run", "--config", "vitest.quality.config.mts", "--coverage", "--reporter=json", `--outputFile=${path.join(out,"private/coverage-tests.json")}`], { cwd: web, env, encoding: "utf8", timeout: 25 * 60 * 1000, maxBuffer: 32 * 1024 * 1024 });
fs.writeFileSync(path.join(out,"private/coverage.local.log"), `${result.stdout || ""}\n${result.stderr || ""}`);
const rawSummaryPath = path.join(out,"coverage/coverage-summary.json");
const rawSummary = readJson(rawSummaryPath).value;
if (rawSummary && typeof rawSummary === "object") {
  const sanitized=Object.fromEntries(Object.entries(rawSummary).map(([file,data])=>[file==="total" ? file : path.relative(root,file).replaceAll("\\","/"),data]));
  fs.writeFileSync(path.join(out,"coverage-summary.json"),JSON.stringify(sanitized,null,2)+"\n");
}
const rawPath = path.join(out,"private/coverage-tests.json");
const tests = sanitizeTests(readJson(rawPath).value, root);
if (tests) fs.writeFileSync(path.join(out,"coverage-tests-summary.json"),JSON.stringify(tests,null,2)+"\n");
const summary = readJson(path.join(out,"coverage-summary.json")), testSummary = readJson(path.join(out,"coverage-tests-summary.json"));
const inputsAfter = coverageInputs(root), sourceAfter = digest();
const evidence = { schemaVersion:2, sha:startedSha, finishedSha:execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim(), inputContractVersion:inputsBefore.version, inputsDigest:inputsBefore.digest, finishedInputsDigest:inputsAfter.digest, inputFiles:inputsBefore.files, inputsUnchanged:inputsBefore.digest===inputsAfter.digest, summarySha256:summary.bytes ? sha256(summary.bytes) : null, testsSha256:testSummary.bytes ? sha256(testSummary.bytes) : null, runtime:{node:process.version,platform:process.platform,arch:process.arch}, sourceDigest:before, sourceUnchanged:before===sourceAfter, exitCode:result.status, timedOut:result.error?.code === "ETIMEDOUT", seconds:Math.round((performance.now()-start)/10)/100, tests };
const eligible=execFileSync("git",["ls-files","-z"],{cwd:root,encoding:"utf8"}).split("\0").filter(file=>file && exclusion(file)===null && fs.existsSync(path.join(root,file)));
evidence.validationErrors=evidenceErrors({evidence,summary,testSummary,currentInputs:inputsAfter,sourceDigest:sourceAfter,eligible});
fs.writeFileSync(path.join(out,"coverage-evidence.json"), JSON.stringify(evidence,null,2)+"\n");
console.log(JSON.stringify({...evidence,tests:tests && {...tests,fileResults:undefined}},null,2));
process.exitCode = evidence.validationErrors.length ? 1 : 0;
