import { defineConfig } from "@playwright/test";

// Synthetic-only component acceptance; never consumes .env or hosted fixtures.
export default defineConfig({
  metadata: { nativeLocal: true },
  testDir: "./e2e", testMatch: "native-classroom-local.spec.ts", workers: 1,
  fullyParallel: false, retries: 0, timeout: 90_000,
  expect: { timeout: 15_000 }, outputDir: "test-results/native-local",
  reporter: [["list"], ["json", { outputFile: "../output/native-classroom-local/playwright.json" }]],
  use: { baseURL: "http://127.0.0.1:4337", actionTimeout: 15_000, navigationTimeout: 20_000, trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: { command: "node scripts/verify-native-classroom-local.mjs", url: "http://127.0.0.1:4337", reuseExistingServer: true, timeout: 90_000 },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }, { name: "webkit", use: { browserName: "webkit" } }],
});
