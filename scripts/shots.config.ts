import { defineConfig, devices } from '@playwright/test';

// Review screenshots (`npm run shots`). Reuses a running server on PORT (default 3000), or builds
// and starts one. Images go to test-results/shots/{locale}-{route}-{width}.png.
const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: '.',
  testMatch: 'shots.spec.ts',
  outputDir: '../test-results/shots-artifacts',
  fullyParallel: true,
  reporter: [['list']],
  timeout: 120_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 300_000,
  },
});
