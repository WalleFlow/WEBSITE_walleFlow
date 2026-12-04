import { defineConfig, devices } from '@playwright/test';

// Phase 8 review screenshots: every public page, EN and ES, at the 8 widths of docs/02.
// Needs a running production server on PORT (no webServer: start it yourself with the dist dir
// you want). Images go to test-results/shots-p8/ (or SHOTS_OUT); SHOTS_ROUTES filters routes
// (comma-separated file slugs: home, how-it-works, solutions_rentals, 404, ...), SHOTS_WIDTHS filters widths.
const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: '.',
  testMatch: 'shots-p8.spec.ts',
  outputDir: '../test-results/shots-p8-artifacts',
  fullyParallel: true,
  workers: Number(process.env.SHOTS_WORKERS ?? 3),
  reporter: [['line']],
  timeout: 120_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices['Desktop Chrome'],
  },
});
