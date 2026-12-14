import { cpSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const nextRoot = dirname(require.resolve("next/package.json"));
const wasmRoot = dirname(require.resolve("@next/swc-wasm-nodejs/package.json"));
const nextVersion = JSON.parse(readFileSync(join(nextRoot, "package.json"), "utf8")).version;
const wasmVersion = JSON.parse(readFileSync(join(wasmRoot, "package.json"), "utf8")).version;
if (nextVersion !== wasmVersion) {
  throw new Error(`SWC WASM ${wasmVersion} must match Next.js ${nextVersion}. Update both exact versions together.`);
}

// Next 16.5's fallback resolves an absolute cache path after native loading fails.
// Populate that cache from our locked dependency, before Next can attempt a download.
const fallback = join(nextRoot, "wasm", "@next", "swc-wasm-nodejs");
mkdirSync(dirname(fallback), { recursive: true });
cpSync(wasmRoot, fallback, { recursive: true, force: true });
console.log(`Local SWC WASM fallback: ${wasmVersion} (no build-time compiler download required)`);
