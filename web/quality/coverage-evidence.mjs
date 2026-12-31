import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

export const INPUT_CONTRACT_VERSION = 1;
export const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const digestPattern = /^[a-f0-9]{64}$/;
const metrics = ["statements", "branches", "functions", "lines"];
const safePath = value => typeof value === "string" && value.length > 0 && !path.isAbsolute(value) && !value.split("/").includes("..") && !value.includes("\\");
const secretPath = name => /(^|\/)(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|\.aws|\.ssh|credentials)(?:\/|$)|\.(?:pem|p12|pfx|key)$/i.test(name);
const generatedPath = name => /(^|\/)(?:node_modules|\.git|\.next|\.quality-artifacts|\.local-checks)\//.test(name) || /^web\/(?:dist|build|out)\//.test(name);
const documentation = name => /\.(?:md|mdx|rst)$/i.test(name) || /(^|\/)(?:LICENSE|NOTICE|CHANGELOG)(?:\.txt)?$/i.test(name);

/** Conservative tracked-input contract, not a hermetic sandbox or signature.
 * Data/assets/SQL/scripts are included because tests may read them indirectly.
 * Only measurement output, secrets, generated output and unreferenced prose are omitted.
 */
export function coverageInputs(root) {
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }).split("\0").filter(Boolean).sort();
  const candidates = tracked.filter(name => !secretPath(name) && !generatedPath(name) && name !== "web/quality/baseline.json");
  // Catch prose fixtures and literal documentation dependencies without binding ordinary prose edits.
  const references = candidates.filter(name => /\.[cm]?[jt]sx?$/.test(name)).map(name => {
    try { return fs.readFileSync(path.join(root, name), "utf8"); } catch { return ""; }
  }).join("\n");
  const selected = candidates.filter(name => !documentation(name) || /(^|\/)(?:content|fixtures|__fixtures__|__tests__)\//.test(name) || references.includes(path.posix.basename(name)));
  const hash = createHash("sha256");
  hash.update(`wke-coverage-inputs:${INPUT_CONTRACT_VERSION}\0`);
  for (const name of selected) {
    let content;
    try { content = sha256(fs.readFileSync(path.join(root, name))); }
    catch (error) { if (error.code !== "ENOENT") throw error; content = "missing-tracked-file"; }
    hash.update(`${Buffer.byteLength(name)}:${name}\0${content}\n`);
  }
  return { version: INPUT_CONTRACT_VERSION, digest: hash.digest("hex"), files: selected.length };
}

export function readJson(file) {
  try { const bytes = fs.readFileSync(file); return { bytes, value: JSON.parse(bytes.toString("utf8")) }; }
  catch { return { bytes: null, value: null }; }
}

export function sanitizeTests(raw, root) {
  if (!raw || !Array.isArray(raw.testResults)) return null;
  const stats = Object.fromEntries(["numTotalTests", "numPassedTests", "numFailedTests", "numPendingTests", "numTodoTests", "numTotalTestSuites", "numPassedTestSuites", "numFailedTestSuites", "numPendingTestSuites", "success"].map(key => [key, raw[key]]));
  stats.files = raw.testResults.length;
  stats.retries = 0;
  stats.fileResults = raw.testResults.map(file => {
    const counts = { passed: 0, failed: 0, skipped: 0, todo: 0, pending: 0, invalid: 0 };
    if (!Array.isArray(file.assertionResults)) counts.invalid++;
    for (const test of file.assertionResults || []) {
      if (Object.hasOwn(counts, test.status)) counts[test.status]++;
      else counts.invalid++;
      stats.retries += test.retryReasons?.length || 0;
    }
    return { path: typeof file.name === "string" ? path.relative(root, file.name).replaceAll("\\", "/") : "", status: file.status, ...counts };
  });
  return stats;
}

export function testResultErrors(tests) {
  if (!tests) return ["missing-test-results"];
  const fields = ["numTotalTests", "numPassedTests", "numFailedTests", "numPendingTests", "numTodoTests", "numTotalTestSuites", "numPassedTestSuites", "numFailedTestSuites", "numPendingTestSuites", "files", "retries"];
  if (fields.some(key => !Number.isSafeInteger(tests[key]) || tests[key] < 0)) return ["invalid-test-counters"];
  const errors = [];
  if (tests.success !== true || tests.numFailedTests !== 0 || tests.numFailedTestSuites !== 0 || tests.numPendingTestSuites !== 0) errors.push("failed-or-unfinished-test-run");
  if (!tests.numTotalTests || !tests.numPassedTests || !tests.numTotalTestSuites || !tests.files) errors.push("empty-test-run");
  if (tests.numPassedTests + tests.numFailedTests + tests.numPendingTests + tests.numTodoTests !== tests.numTotalTests || tests.numPassedTestSuites + tests.numFailedTestSuites + tests.numPendingTestSuites !== tests.numTotalTestSuites) errors.push("inconsistent-test-counters");
  if (!Array.isArray(tests.fileResults) || tests.fileResults.length !== tests.files) return [...errors, "missing-test-file-results"];
  const seen = new Set(), sums = { passed: 0, failed: 0, skipped: 0, todo: 0 };
  for (const file of tests.fileResults) {
    if (!safePath(file.path) || seen.has(file.path)) errors.push("invalid-test-file-path");
    seen.add(file.path);
    if (file.status !== "passed" || file.pending !== 0 || file.invalid !== 0) errors.push("failed-or-unfinished-test-file");
    for (const key of Object.keys(sums)) {
      if (!Number.isSafeInteger(file[key]) || file[key] < 0) errors.push("invalid-test-file-counters");
      else sums[key] += file[key];
    }
  }
  if (sums.passed !== tests.numPassedTests || sums.failed !== tests.numFailedTests || sums.skipped !== tests.numPendingTests || sums.todo !== tests.numTodoTests) errors.push("inconsistent-test-file-counters");
  return [...new Set(errors)];
}

export function summaryErrors(summary) {
  if (!summary || typeof summary !== "object" || !summary.total || Object.keys(summary).length < 2) return ["empty-or-invalid-coverage-summary"];
  const totals = Object.fromEntries(metrics.map(name => [name, { total: 0, covered: 0 }]));
  for (const [file, data] of Object.entries(summary)) {
    if (file !== "total" && !safePath(file)) return ["invalid-coverage-file-path"];
    for (const metric of metrics) {
      const item = data?.[metric];
      if (!item || !Number.isSafeInteger(item.total) || !Number.isSafeInteger(item.covered) || item.total < 0 || item.covered < 0 || item.covered > item.total || !(item.pct === "Unknown" && item.total === 0) && !(typeof item.pct === "number" && Number.isFinite(item.pct) && item.pct >= 0 && item.pct <= 100)) return ["invalid-coverage-counters"];
      if (file !== "total") { totals[metric].total += item.total; totals[metric].covered += item.covered; }
    }
  }
  if (metrics.some(metric => totals[metric].total !== summary.total[metric].total || totals[metric].covered !== summary.total[metric].covered)) return ["inconsistent-coverage-totals"];
  return [];
}

/** Revalidate bytes and counters on every report; never trust an exit code alone. */
export function evidenceErrors({ evidence, summary, testSummary, currentInputs, sourceDigest, eligible, runtime = { node: process.version, platform: process.platform, arch: process.arch } }) {
  const errors = [];
  if (!evidence || evidence.schemaVersion !== 2) return ["missing-or-legacy-coverage-evidence"];
  if (evidence.inputContractVersion !== INPUT_CONTRACT_VERSION || !digestPattern.test(evidence.inputsDigest || "") || evidence.inputsDigest !== currentInputs.digest || evidence.finishedInputsDigest !== evidence.inputsDigest || evidence.inputFiles !== currentInputs.files || evidence.inputsUnchanged !== true) errors.push("stale-or-changed-coverage-inputs");
  if (evidence.sourceDigest !== sourceDigest || evidence.sourceUnchanged !== true) errors.push("stale-or-changed-application-source");
  if (!summary.bytes || !digestPattern.test(evidence.summarySha256 || "") || sha256(summary.bytes) !== evidence.summarySha256) errors.push("missing-or-swapped-coverage-summary");
  if (!testSummary.bytes || !digestPattern.test(evidence.testsSha256 || "") || sha256(testSummary.bytes) !== evidence.testsSha256 || !isDeepStrictEqual(testSummary.value, evidence.tests)) errors.push("missing-or-swapped-test-results");
  if (evidence.exitCode !== 0 || evidence.timedOut !== false) errors.push("unsuccessful-coverage-command");
  if (!isDeepStrictEqual(evidence.runtime, runtime)) errors.push("coverage-runtime-mismatch");
  errors.push(...summaryErrors(summary.value), ...testResultErrors(testSummary.value));
  if (eligible.some(file => !Object.hasOwn(summary.value || {}, file))) errors.push("partial-coverage");
  return [...new Set(errors)];
}
