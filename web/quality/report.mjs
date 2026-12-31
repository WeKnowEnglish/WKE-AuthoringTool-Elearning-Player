import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { analyze, compare } from "./analyze.mjs";
import { coverageInputs, readJson, evidenceErrors, summaryErrors } from "./coverage-evidence.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const web = path.join(root, "web"), out = path.join(web, ".quality-artifacts");
const policy = JSON.parse(fs.readFileSync(path.join(web, "quality/policy.json"), "utf8"));
const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).trim();
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const start = performance.now();
const require = createRequire(import.meta.url);
const toolVersions = { typescript: require("typescript/package.json").version, vitest: require("vitest/package.json").version, coverageV8: require("@vitest/coverage-v8/package.json").version };
const tracked = git(["ls-files", "-z"]).split("\0").filter(Boolean);
const code = tracked.filter(p => /\.[cm]?[jt]sx?$/.test(p) && !/^(?:node_modules\/|web\/(?:dist|build|\.next)\/|packages\/[^/]+\/(?:node_modules|dist|build)\/)/.test(p));
const files = code.filter(p => fs.existsSync(path.join(root, p))).map(p => ({ path: p, text: fs.readFileSync(path.join(root, p), "utf8") }));
const manifests = Object.fromEntries(tracked.filter(p => /(^|\/)package.json$/.test(p) && !/node_modules|docs\/archive/.test(p)).map(p => [p, JSON.parse(fs.readFileSync(path.join(root, p), "utf8"))]));
const report = { schemaVersion: 1, provenance: { sha: git(["rev-parse", "HEAD"]), dirty: Boolean(git(["status", "--porcelain"])), node: process.version, npm: process.env.npm_config_user_agent?.match(/npm\/([\d.]+)/)?.[1] || null, platform: process.platform, arch: process.arch, tools: toolVersions, policySourceCommit: policy.sourceCommit }, ...analyze(files, policy, manifests) };
report.educationalValidators = { scripts: Object.fromEntries(Object.entries(manifests["web/package.json"].scripts).filter(([name])=>/grammar|gke|student-copy|secondary-cloze|lexicon|quiz-eligibility/.test(name))), source: tracked.filter(p=>/^web\/(lib\/esl-language-quality|lib\/secondary\/secondary-sentence-quality-check|scripts\/(audit-student-facing-copy|validate-grammar-content|report-secondary-cloze-coverage))\./.test(p)), status:"Inventoried only; no educational validators rewritten or new pedagogical efficacy claims." };
report.lintPolicy = { warningRules: report.inventory.lintOverrides.filter(rule=>["warn","1"].includes(rule.level)).map(rule=>rule.rule), releaseCommand:"npm run lint -- --quiet (unchanged)", warningVisibility:"Existing CI quiet mode suppresses warnings. Run npm run lint for full warning visibility; quality diagnostics do not suppress or reconfigure lint." };
const areaFor = file => {
  if (file.startsWith("packages/")) return file.split("/").slice(0, 2).join("/");
  if (file.startsWith("web/lib/")) return file.split("/").slice(0, 3).join("/");
  return file.split("/").slice(0, 2).join("/");
};
// Match Istanbul/V8's two-decimal truncation rather than inflating provider values.
const pct = metric => metric.total ? Math.floor(metric.covered / metric.total * 10000) / 100 : null;
const coverageFile = path.resolve(web, arg("coverage") || ".quality-artifacts/coverage-summary.json");
if (fs.existsSync(coverageFile)) {
  const summaryRecord = readJson(coverageFile);
  const invalidSummary = summaryErrors(summaryRecord.value);
  const summary = invalidSummary.length ? {} : summaryRecord.value;
  const areas = {}, coverageFiles = {};
  for (const [file, data] of Object.entries(summary)) {
    if (file === "total") continue;
    const relative = (path.isAbsolute(file) ? path.relative(root, file) : file).replaceAll("\\", "/");
    if (!report.inventory.eligible.includes(relative)) continue;
    coverageFiles[relative] = data;
    const area = areas[areaFor(relative)] ||= {};
    for (const metric of ["statements", "branches", "functions", "lines"]) {
      const sum = area[metric] ||= { total: 0, covered: 0, skipped: 0 };
      sum.total += data[metric].total; sum.covered += data[metric].covered; sum.skipped += data[metric].skipped;
    }
  }
  const total = Object.fromEntries(["statements","branches","functions","lines"].map(metric=>[metric,{total:0,covered:0,skipped:0,pct:null}]));
  for (const area of Object.values(areas)) for (const [metric, data] of Object.entries(area)) {
    data.pct = pct(data);
    const sum = total[metric] ||= { total: 0, covered: 0, skipped: 0 };
    sum.total += data.total; sum.covered += data.covered; sum.skipped += data.skipped;
  }
  for (const value of Object.values(total)) value.pct = pct(value);
  const evidencePath = path.join(out, "coverage-evidence.json");
  const evidence = readJson(evidencePath).value;
  const validityErrors=evidenceErrors({evidence,summary:summaryRecord,testSummary:readJson(path.join(out,"coverage-tests-summary.json")),currentInputs:coverageInputs(root),sourceDigest:report.sourceDigest,eligible:report.inventory.eligible});
  report.coverage = { total, areas, files: coverageFiles, missingEligible: report.inventory.eligible.filter(p => !(p in coverageFiles)), evidence, validityErrors };
  // A partial report must not silently masquerade as full coverage.
  if (validityErrors.length) report.coverage.incomplete = true;
} else report.coverage = null;
const baselinePath = path.resolve(web, arg("baseline") || "quality/baseline.json");
let regressions = [], improvements = [], baselineAvailable = false;
const coverageDeltas = [];
if (fs.existsSync(baselinePath)) {
  const baseline = JSON.parse(fs.readFileSync(baselinePath, "utf8"));
  baselineAvailable = true;
  let changedPaths;
  if (arg("base")) changedPaths = new Set(git(["diff", "--name-only", arg("base"), "--"]).split("\n").filter(Boolean));
  regressions = compare(report, baseline, { changedPaths, requireCoverage: process.argv.includes("--require-coverage") });
  const currentFindings = new Map(report.findings.map(f=>[f.key,f.value]));
  improvements = baseline.findings.filter(f=>(currentFindings.get(f.key)||0)<f.value).map(f=>({key:f.key,before:f.value,after:currentFindings.get(f.key)||0}));
  if (baseline.coverage?.areas && report.coverage?.areas) for (const [area,data] of Object.entries({TOTAL:baseline.coverage.total,...baseline.coverage.areas})) for (const metric of ["statements","branches","functions","lines"]) {
    const before=data[metric]?.pct, after=(area==="TOTAL" ? report.coverage.total : report.coverage.areas[area])?.[metric]?.pct;
    if (typeof before==="number" && typeof after==="number") coverageDeltas.push({area,metric,before,after,delta:Math.round((after-before)*100)/100});
  }
}
report.delta = { baselineAvailable, regressions, improvements, coverageDeltas };
report.policy = policy;
report.seconds = Math.round((performance.now() - start) / 10) / 100;
const counts = {};
for (const finding of report.findings) counts[finding.rule] = (counts[finding.rule] || 0) + 1;
report.counts = counts;
const lines = ["# WKE quality report", "", `Commit: \`${report.provenance.sha}\`; dirty: ${report.provenance.dirty}; Node: ${process.version}; scan: ${report.seconds}s.`, "", "Read-only diagnostics. Existing debt is reported; optional delta enforcement requires review. Coverage is execution evidence, not learning quality.", "", `Eligible source files: ${report.inventory.eligible.length}. Default unit files: ${report.inventory.unitDefault.length}. Tests outside default glob: ${report.inventory.testsOutsideDefault.length}. Browser spec files: ${report.inventory.browser.length}.`, "", "## Diagnostics", "", "| Rule | Findings |", "|---|---:|", ...Object.entries(counts).map(([rule, count]) => `| ${rule} | ${count} |`), "", `Delta regressions: ${regressions.length}. Baseline available: ${baselineAvailable}.`, "", "## Coverage by area", "", "| Area | Statements | Branches | Functions | Lines |", "|---|---:|---:|---:|---:|"];
if (report.coverage) for (const [area, data] of Object.entries({ TOTAL: report.coverage.total, ...report.coverage.areas }).sort(([a], [b]) => a.localeCompare(b))) lines.push(`| ${area} | ${["statements", "branches", "functions", "lines"].map(m => `${data[m].total ? `${data[m].pct}%` : "n/a"} (${data[m].covered}/${data[m].total})`).join(" | ")} |`);
else lines.push("| Not measured in this run | — | — | — | — |");
if (report.coverage) {
  const evidence=report.coverage.evidence, tests=evidence?.tests;
  lines.push("", `Coverage status: ${report.coverage.incomplete ? "INCOMPLETE / not accepted by --require-coverage" : "complete; tracked inputs, summary bytes and test results verified"}. Test exit: ${evidence?.exitCode ?? "unavailable"}; duration: ${evidence?.seconds ?? "unavailable"}s.`, `Executed tests: ${tests?.numPassedTests ?? "unavailable"} passed, ${tests?.numFailedTests ?? "unavailable"} failed, ${tests?.numPendingTests ?? "unavailable"} pending/skipped; files: ${tests?.files ?? "unavailable"}; recorded retries: ${tests?.retries ?? "unavailable"}.`, `Coverage evidence validation: ${report.coverage.validityErrors.join(", ") || "passed"}.`);
}
if (baselineAvailable) {
  lines.push("", "## Baseline delta", "", `Severe regressions: ${regressions.length}. Improved diagnostic keys: ${improvements.length}. Full changes are in report.json.`, "", "| Kind | Scope | Before | After |", "|---|---|---:|---:|", ...regressions.slice(0,30).map(item=>`| ${item.kind} | ${(item.key || [item.area,item.path,item.metric].filter(Boolean).join(" / ") || "coverage").replaceAll("|"," / ")} | ${item.before ?? "n/a"} | ${item.after ?? "n/a"} |`));
  const changedCoverage=coverageDeltas.filter(item=>item.delta!==0);
  if (changedCoverage.length) lines.push("", "| Area | Metric | Percentage-point change |", "|---|---|---:|", ...changedCoverage.slice(0,40).map(item=>`| ${item.area} | ${item.metric} | ${item.delta>0?"+":""}${item.delta} |`));
}
lines.push("", `Coverage missing eligible files: ${report.coverage?.missingEligible.length ?? "not measured"}.`, "", "## Highest complexity functions", "", "| Path | Function | Complexity |", "|---|---|---:|", ...report.findings.filter(f => f.rule === "complexity").sort((a,b) => b.value-a.value).slice(0, 20).map(f => `| ${f.path}:${f.line} | ${f.symbol.replaceAll("|", " ")} | ${f.value} |`), "", "## Exclusions", "", ...policy.exclusions.map(e => `- ${e.pattern}: ${e.reason}`), "", "## Limits", "", ...policy.limitations.map(item => `- ${item}`), "", "Full path-level diagnostics and review candidates are in report.json. No source bodies, comments, credentials or environment values are included.", "");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync(path.join(out, "report.md"), lines.join("\n"));
console.log(`Quality report: ${report.inventory.eligible.length} source files; ${report.findings.length} findings; ${regressions.length} regressions; ${report.seconds}s. Artifacts: web/.quality-artifacts/report.{md,json}`);
if (process.argv.includes("--check") && !baselineAvailable) console.error("Quality check: baseline is missing; no baseline was created or accepted.");
if (process.argv.includes("--check") && process.argv.includes("--require-coverage") && (!report.coverage || report.coverage.incomplete)) console.error("Quality check: coverage is missing, stale, incomplete, or from a failing test run.");
if (process.argv.includes("--check") && (!baselineAvailable || regressions.length || (process.argv.includes("--require-coverage") && (!report.coverage || report.coverage.incomplete)))) process.exitCode = 1;
