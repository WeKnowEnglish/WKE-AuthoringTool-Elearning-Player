import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://127.0.0.1:${port}`;
// Release CI exercises the same managed standalone artifact that is shipped.
// The normal local Playwright command retains its development server.
const useStandalone = process.env.WKE_PLAYWRIGHT_TARGET === "standalone";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 90_000,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    navigationTimeout: 60_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: useStandalone ? "node dist/server.js" : `npm run dev:webpack -- --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...(useStandalone ? { PORT: String(port), HOSTNAME: "127.0.0.1", WKE_MANAGED_HOSTING: "true" } : {}),
      NEXT_PUBLIC_STUDENT_SELF_REGISTRATION_ENABLED: "false",
      // Public released media only. Authentication stays on the placeholder project.
      NEXT_PUBLIC_MEDIA_BASE_URL: "https://vmqvhzghfbwcfnxittta.supabase.co/storage/v1/object/public/site_media",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_ANON_KEY: "browser-test-placeholder-key",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "browser-test-placeholder-key",
    },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
