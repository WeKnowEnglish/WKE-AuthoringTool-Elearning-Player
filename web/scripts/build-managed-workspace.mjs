import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Keep managed-build stages independent of package-manager workspace rewriting
// and automatic pre/post lifecycle hooks (which differ between npm and Bun).
const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const npmVersion = process.env.npm_config_user_agent?.match(/(?:^|\s)npm\/([\d.]+)/)?.[1] ?? "not reported";
console.log(`Managed build toolchain: Node ${process.version}; npm ${npmVersion}`);
const stages = [
  ["scripts/check-web-workspace.mjs"],
  ["scripts/check-classroom-realtime-rollout.mjs"],
  ["scripts/ensure-explore-hotspots-react.mjs"],
  ["--run", "validate:grammar"],
  ["scripts/prepare-swc-wasm.mjs"],
  ["scripts/run-managed-build.mjs"],
  ["scripts/prepare-managed-standalone.mjs"],
];
for (const args of stages) {
  const result = spawnSync(process.execPath, args, {
    cwd: webRoot,
    env: { ...process.env, WKE_MANAGED_HOSTING: "true" },
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
