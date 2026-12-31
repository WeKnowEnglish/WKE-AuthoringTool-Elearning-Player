import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "web/.quality-artifacts");
fs.mkdirSync(out, { recursive: true });
const npm = process.env.npm_execpath || path.join(path.dirname(process.execPath), "node_modules/npm/bin/npm-cli.js");
// Do not inherit service credentials or live-acceptance flags into tests/builds.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(path|systemroot|windir|temp|tmp|comspec|pathext|appdata|localappdata|programfiles|programfiles\(x86\)|userprofile|homedrive|homepath|processor_architecture|number_of_processors)$/i.test(key)));
Object.assign(env, {
  CI: "true", NO_COLOR: "1", NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_STUDENT_SELF_REGISTRATION_ENABLED: "false",
  NEXT_PUBLIC_MEDIA_BASE_URL: "https://vmqvhzghfbwcfnxittta.supabase.co/storage/v1/object/public/site_media",
  SUPABASE_URL: "https://example.supabase.co", SUPABASE_ANON_KEY: "ci-placeholder-key",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "ci-placeholder-key",
  WKE_PLAYWRIGHT_TARGET: "standalone",
});
const steps = [
  ["audit", root, ["audit", "--omit=dev", "--audit-level=high"]],
  ["lint", "web", ["run", "lint", "--", "--quiet"]],
  ["typecheck", "web", ["run", "typecheck"]],
  ["unit", "web", ["test"]],
  ["controller", "web", ["run", "test:hostinger:release-controller"]],
  ["metadata", "web", ["run", "test:hostinger:release-metadata"]],
  ["media", "web", ["run", "test:hostinger:released-media"]],
  ["canonical", "web", ["--test", "scripts/canonical-redirects.test.mjs"]],
  ["build", root, ["run", "build"]],
  ["browser-install", "web", ["exec", "--", "playwright", "install", "chromium"]],
  ["browser", "web", ["run", "test:e2e"]],
  ["seo", "web", ["run", "test:seo"]],
];
const selected = process.argv.find(a => a.startsWith("--only="))?.slice(7).split(",");
const evidencePath = path.join(out, process.argv.find(a => a.startsWith("--output="))?.slice(9) || "release-evidence.json");
const evidence = { schemaVersion: 1, sha: spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).stdout.trim(), node: process.version, steps: [] };
for (const [name, cwd, args] of steps) {
  if (selected && !selected.includes(name)) continue;
  console.log(`Starting ${name}`);
  const start = performance.now();
  // Raw local diagnostics are deliberately separate from uploadable summaries.
  const logPath = path.join(out, `${name}.local.log`), descriptor = fs.openSync(logPath,"w");
  const directNode = name === "canonical";
  const result = spawnSync(process.execPath, directNode ? args : [npm, ...args], { cwd: path.resolve(root, cwd), env, stdio:["ignore",descriptor,descriptor], timeout: 25 * 60 * 1000 });
  fs.closeSync(descriptor);
  const output = fs.readFileSync(logPath,"utf8");
  const counts = output.replace(/\x1b\[[0-9;]*m/g, "").split(/\r?\n/).filter(line => /^\s*(Test Files|Tests\s|Duration|# tests |# pass |# fail |# skipped |# duration_ms|ℹ (tests|suites|pass|fail|skipped|duration_ms) |\d+ (passed|failed|skipped|flaky))/.test(line)).map(line => line.trim());
  const record = { name, command: `${directNode ? "node" : "npm"} ${args.join(" ")}`, exitCode: result.status, signal: result.signal, timedOut: result.error?.code === "ETIMEDOUT", seconds: Math.round((performance.now() - start) / 10) / 100, counts };
  evidence.steps.push(record);
  fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + "\n");
  console.log(JSON.stringify(record));
}
process.exitCode = evidence.steps.some(step => step.exitCode !== 0) ? 1 : 0;
