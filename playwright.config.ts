import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  timeout: 30_000,
  workers: 1,
  use: {
    trace: 'on-first-retry',
    launchOptions: { chromiumSandbox: process.env.COVERAGE_LOCAL_SANDBOX === '1' },
    ...devices['Desktop Chrome'],
  },
});
