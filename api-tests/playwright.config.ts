import { defineConfig } from "@playwright/test";
import { env } from "./config/env";

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./tests",
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  // One retry in CI, so a network blip does not block a merge. A test that fails and then passes is
  // reported as flaky and shown in the Grafana dashboard. Locally there are no retries.
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  globalTeardown: "./teardown/global-teardown.ts",
  timeout: 15000,
  expect: { timeout: 5000 },
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    // Machine-readable results, read by reporting/push-metrics.ts
    ["json", { outputFile: "test-results/results.json" }],
  ],
  use: {
    baseURL: env.baseUrl,
    trace: "retain-on-failure", // keep a recording of failures
  },
});
