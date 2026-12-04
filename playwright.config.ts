import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: './tests/e2e',
  // Keep test-results/shots (npm run shots) when the e2e suite cleans its own output.
  outputDir: './test-results/e2e',
  // Safety net for the contact tests: removes any lead with an @e2e.walleflow.test address.
  globalTeardown: './tests/e2e/contact-teardown.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    // Lets the consent/tracking/lp suites inject fake integration IDs (D-081; ignored in production).
    env: { ...process.env, NEXT_PUBLIC_WALLE_TEST_OVERRIDES: '1' } as Record<string, string>,
    timeout: 300_000,
  },
});
