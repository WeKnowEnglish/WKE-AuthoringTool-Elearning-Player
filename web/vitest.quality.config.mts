import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import base from "./vitest.config";
import { coverageInclude, coverageExclude } from "./quality/source-scope.mjs";

const webRoot = path.dirname(fileURLToPath(import.meta.url));
// Coverage owns the repository root; the test project retains web's working directory.
// This includes unexecuted workspace packages without changing any release tests.
export default defineConfig({
  root: path.resolve(webRoot, ".."),
  resolve: base.resolve,
  test: {
    // Bound instrumentation overhead; keep the release suite's worker policy untouched.
    maxWorkers: 2,
    minWorkers: 1,
    projects: [{
      root: webRoot,
      resolve: base.resolve,
      test: {
        ...base.test,
        name: "web-quality",
        include: ["lib/**/*.test.{ts,tsx}", "components/**/*.test.{ts,tsx}", "app/**/*.test.{ts,tsx}", "../packages/*/src/**/*.test.{ts,tsx}"],
      },
    }],
    coverage: {
      provider: "v8",
      all: true,
      include: coverageInclude,
      exclude: coverageExclude,
      reporter: ["json-summary"],
      reportsDirectory: path.join(webRoot, ".quality-artifacts/coverage"),
      reportOnFailure: true,
    },
  },
});
