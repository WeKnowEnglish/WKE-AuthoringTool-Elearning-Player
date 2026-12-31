import { defineConfig,devices } from "@playwright/test";
export default defineConfig({
  metadata:{trialLocal:true},
  globalTeardown:"./e2e/trial-local-teardown.mjs",
  testDir:"./e2e",testMatch:"trial-classroom-local.spec.ts",workers:1,fullyParallel:false,timeout:120000,
  use:{baseURL:"http://127.0.0.1:4338",actionTimeout:10000,screenshot:"only-on-failure",trace:"retain-on-failure"},
  webServer:{command:"node scripts/verify-native-classroom-local.mjs --trial",url:"http://127.0.0.1:4338",reuseExistingServer:false,timeout:120000,env:{PORT:"4338"}},
  projects:[{name:"desktop",use:{...devices["Desktop Chrome"]}},{name:"mobile-390",use:{...devices["iPhone 13"],defaultBrowserType:"chromium"}}],
});
