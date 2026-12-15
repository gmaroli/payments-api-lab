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
  retries: 0,
  workers: 1,
  globalTeardown: "./teardown/global-teardown.ts",
  timeout: 15000,
  expect: { timeout: 5000 },
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: env.baseUrl,
    trace: "retain-on-failure", // keep a recording of failures
  },
});
