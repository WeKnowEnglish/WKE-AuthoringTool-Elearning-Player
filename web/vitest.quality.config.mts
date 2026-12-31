import { mergeConfig, defineConfig } from "vitest/config";
import base from "./vitest.config";
import { coverageInclude, coverageExclude } from "./quality/source-scope.mjs";

// A separate entry point: the existing release test configuration stays unchanged.
export default mergeConfig(base, defineConfig({
  test: {
    // Bound instrumentation overhead; keep the release suite's worker policy untouched.
    maxWorkers: 2,
    minWorkers: 1,
    include: ["lib/**/*.test.{ts,tsx}", "components/**/*.test.{ts,tsx}", "app/**/*.test.{ts,tsx}", "../packages/*/src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      all: true,
      allowExternal: true,
      include: coverageInclude,
      exclude: coverageExclude,
      reporter: ["json-summary"],
      reportsDirectory: ".quality-artifacts/coverage",
      reportOnFailure: true,
    },
  },
}));
