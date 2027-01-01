import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { tests, sources, mutants, regressions } from "./critical-path-cases.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const web = path.join(root, "web"), out = path.join(root, ".local-checks/pass-b");
const privateDir = path.join(out, "private"), journalPath = path.join(privateDir, "mutation-journal.json");
fs.mkdirSync(privateDir, { recursive: true });
const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).trim();
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
function inputsDigest() {
  const digest = createHash("sha256");
  const names = git(["ls-files", "-z"]).split("\0").filter(Boolean).sort();
  let files = 0;
  for (const name of names) {
    if (/(^|\/)(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|credentials|\.aws|\.ssh)(?:\/|$)|\.(pem|pfx|p12|key)$/i.test(name)) continue;
    digest.update(`${Buffer.byteLength(name)}:${name}\0${hash(fs.readFileSync(path.join(root, name)))}\n`); files++;
  }
  return { digest: digest.digest("hex"), files };
}
// Deliberately omit inherited credentials, service URLs and live-acceptance flags.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(path|systemroot|windir|temp|tmp|comspec|pathext|appdata|localappdata|programfiles|programfiles\(x86\)|userprofile|homedrive|homepath|processor_architecture|number_of_processors)$/i.test(key)));
Object.assign(env, { CI: "true", NO_COLOR: "1", NEXT_TELEMETRY_DISABLED: "1" });
function runTests(id, selected = tests, coverage = false) {
  const json = path.join(privateDir, `${id}.json`);
  if (fs.existsSync(json)) fs.unlinkSync(json);
  const started = performance.now();
  const args = [path.join(root, "node_modules/vitest/vitest.mjs"), "run", ...selected, "--maxWorkers=2", "--minWorkers=1", "--reporter=json", `--outputFile=${json}`];
  if (coverage) args.push("--config=vitest.critical.config.mts", "--coverage");
  const result = spawnSync(process.execPath, args, { cwd: web, env, encoding: "utf8", timeout: 120_000, maxBuffer: 16 * 1024 * 1024 });
  fs.writeFileSync(path.join(privateDir, `${id}.log`), `${result.stdout || ""}\n${result.stderr || ""}`);
  let stats = null;
  try { stats = read(json); } catch { /* Missing JSON is a harness failure, never a killed mutant. */ }
  const valid = stats && ["numTotalTests", "numPassedTests", "numFailedTests", "numPendingTests", "numTodoTests"].every(key => Number.isSafeInteger(stats[key]) && stats[key] >= 0) && stats.numTotalTests > 0 && stats.numTotalTests === stats.numPassedTests + stats.numFailedTests + stats.numPendingTests + stats.numTodoTests && Array.isArray(stats.testResults) && stats.testResults.length > 0;
  const failures = valid ? stats.testResults.flatMap(file => file.assertionResults || []).filter(test => test.status === "failed").length : 0;
  const passing = Boolean(valid && stats.success === true && result.status === 0 && stats.numFailedTests === 0 && stats.numPassedTests > 0 && !result.error);
  return { exitCode: result.status, timedOut: result.error?.code === "ETIMEDOUT", seconds: Math.round((performance.now() - started) / 10) / 100, valid: Boolean(valid), passing,
    tests: valid ? { total: stats.numTotalTests, passed: stats.numPassedTests, failed: stats.numFailedTests, skipped: stats.numPendingTests, todo: stats.numTodoTests, files: stats.testResults.length, assertionFailures: failures, retries: stats.testResults.flatMap(file => file.assertionResults || []).reduce((sum, test) => sum + (test.retryReasons?.length || 0), 0) } : null };
}
function restoreJournal() {
  if (!fs.existsSync(journalPath)) return;
  const journal = read(journalPath);
  if (!sources.includes(journal.source)) throw Error("Refusing an unknown journal source");
  const target = path.join(web, journal.source), original = Buffer.from(journal.originalBase64, "base64");
  if (hash(original) !== journal.originalHash) throw Error("Invalid restoration backup");
  const currentHash = hash(fs.readFileSync(target));
  if (![journal.originalHash, journal.mutantHash].includes(currentHash)) throw Error("Source changed outside this runner; preserved it and the recovery journal for review");
  fs.writeFileSync(target, original);
  fs.unlinkSync(journalPath);
}
if (process.argv.includes("--restore")) { restoreJournal(); console.log("Restored the recorded source, if recovery was needed."); process.exit(0); }
if (fs.existsSync(journalPath)) throw Error("Unfinished mutation journal; use --restore before running tests");
const before = inputsDigest(), started = performance.now();
const evidence = { schemaVersion: 1, head: git(["rev-parse", "HEAD"]), runtime: { node: process.version, platform: process.platform, arch: process.arch }, inputContract: "All tracked file bytes except secret-like paths; stage new tests first. No raw contents emitted.", inputs: before };
const mode = process.argv.includes("--mutants") ? "mutants" : process.argv.includes("--coverage") ? "coverage" : "tests";
let failed = false;
if (mode === "mutants") {
  if (git(["rev-parse", "--show-toplevel"]).replaceAll("\\", "/") !== root.replaceAll("\\", "/") || !git(["branch", "--show-current"]).startsWith("quality/critical-path-")) throw Error("Mutations require the isolated critical-path feature worktree");
  const sourcePaths = sources.map(source => `web/${source}`);
  if (git(["diff", "HEAD", "--name-only", "--", ...sourcePaths])) throw Error("Refusing to mutate modified application source");
  evidence.control = runTests("control-before");
  if (!evidence.control.passing) throw Error("Unmodified control failed; no mutation attempted");
  evidence.productRegression = runTests("product-regression", regressions);
  if (!evidence.productRegression.passing) failed = true;
  evidence.mutants = [];
  for (const mutant of mutants) {
    const target = path.join(web, mutant.source), original = fs.readFileSync(target);
    const text = original.toString("utf8");
    if (text.split(mutant.before).length !== 2) throw Error(`Mutation anchor changed or ambiguous: ${mutant.id}`);
    const changed = Buffer.from(text.replace(mutant.before, mutant.after));
    fs.writeFileSync(journalPath, JSON.stringify({ source: mutant.source, originalBase64: original.toString("base64"), originalHash: hash(original), mutantHash: hash(changed) }), { flag: "wx" });
    let result;
    try { fs.writeFileSync(target, changed); result = runTests(mutant.id, [mutant.test]); }
    finally { restoreJournal(); }
    const status = result.passing ? "survived" : result.valid && result.exitCode !== 0 && result.tests.assertionFailures > 0 && !result.timedOut ? "killed" : "invalid";
    evidence.mutants.push({ id: mutant.id, source: `web/${mutant.source}`, test: `web/${mutant.test}`, expectedEquivalent: mutant.equivalent, status, ...result });
    console.log(`${mutant.id}: ${status} (${result.seconds}s)`);
    if (status === "invalid" || !mutant.equivalent && status !== "killed") failed = true;
  }
  evidence.restoredControl = runTests("control-after");
  if (!evidence.restoredControl.passing) failed = true;
  // Evaluate the proposed one-line repair only temporarily; never commit it.
  const repairSource = sources[0], target = path.join(web, repairSource), original = fs.readFileSync(target);
  const text = original.toString("utf8"), anchor = "draft.confirmCompletion();";
  if (text.split(anchor).length !== 2) throw Error("Proposed repair anchor changed");
  const changed = Buffer.from(text.replace(anchor, "inFlight.current = null;\n      draft.confirmCompletion();"));
  fs.writeFileSync(journalPath, JSON.stringify({ source: repairSource, originalBase64: original.toString("base64"), originalHash: hash(original), mutantHash: hash(changed) }), { flag: "wx" });
  try { fs.writeFileSync(target, changed); evidence.temporaryProposedRepair = runTests("proposed-repair", [...tests, ...regressions]); }
  finally { restoreJournal(); }
  if (!evidence.temporaryProposedRepair.passing) failed = true;
  evidence.restoredProductRegression = runTests("restored-product-regression", regressions);
} else {
  evidence.control = runTests(mode, [...tests, ...regressions], mode === "coverage");
  if (!evidence.control.passing) failed = true;
  if (mode === "coverage") {
    const rawPath = path.join(out, "coverage/coverage-summary.json");
    if (!fs.existsSync(rawPath)) throw Error("Missing coverage summary");
    const raw = read(rawPath);
    const summary = Object.fromEntries(Object.entries(raw).map(([name, metrics]) => [name === "total" ? name : path.relative(root, name).replaceAll("\\", "/"), metrics]));
    const bytes = Buffer.from(JSON.stringify(summary, null, 2) + "\n");
    fs.writeFileSync(path.join(out, "coverage-summary.json"), bytes);
    evidence.summarySha256 = hash(bytes);
    evidence.coverage = summary;
    const missing = sources.filter(source => !Object.hasOwn(summary, `web/${source}`));
    evidence.missingEligible = missing;
    if (missing.length || !summary.total?.statements?.total) failed = true;
  }
}
evidence.finishedInputs = inputsDigest();
evidence.inputsUnchanged = before.digest === evidence.finishedInputs.digest;
evidence.sourceRestored = sources.every(source => !git(["diff", "HEAD", "--name-only", "--", `web/${source}`]));
if (!evidence.inputsUnchanged || !evidence.sourceRestored) failed = true;
evidence.seconds = Math.round((performance.now() - started) / 10) / 100;
evidence.passed = !failed;
fs.writeFileSync(path.join(out, `${mode}.json`), JSON.stringify(evidence, null, 2) + "\n");
const lines = [`# Pass B ${mode} evidence`, "", `Head: ${evidence.head}`, `Node: ${evidence.runtime.node}; time: ${evidence.seconds}s.`, `Inputs unchanged: ${evidence.inputsUnchanged}; source restored: ${evidence.sourceRestored}; passed: ${evidence.passed}.`, ""];
if (evidence.mutants) lines.push("| Deliberate fault | Outcome | Equivalent control | Seconds |", "|---|---|---|---:|", ...evidence.mutants.map(item => `| ${item.id} | ${item.status} | ${item.expectedEquivalent} | ${item.seconds} |`));
if (evidence.coverage) lines.push("Critical-path coverage only; this is not whole-app coverage or a branch baseline.", "", ...Object.entries(evidence.coverage).map(([name, values]) => `${name}: statements ${values.statements.pct}%; branches ${values.branches.pct}%; functions ${values.functions.pct}%; lines ${values.lines.pct}%.`));
fs.writeFileSync(path.join(out, `${mode}.md`), lines.join("\n") + "\n");
console.log(`Pass B ${mode}: ${evidence.passed ? "passed" : "failed"}; ${evidence.seconds}s. Sanitized evidence: .local-checks/pass-b/${mode}.{json,md}`);
if (failed) process.exitCode = 1;
