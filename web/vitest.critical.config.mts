import { defineConfig } from "vitest/config";
import base from "./vitest.config";
import { tests, regressions, sources } from "./scripts/critical-path-cases.mjs";
// Separate measurement scope; release discovery and configuration stay unchanged.
export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: [...tests, ...regressions],
    maxWorkers: 2,
    minWorkers: 1,
    coverage: {
      provider: "v8",
      reportOnFailure: true,
      include: sources,
      reporter: ["json-summary"],
      reportsDirectory: "../.local-checks/pass-b/coverage",
    },
  },
});
