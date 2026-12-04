// Lighthouse (mobile, 4 categories) against the running production server, through a Chromium
// launched by Playwright (npx lighthouse cannot spawn Chrome from this path). Set LIGHTHOUSE_CLI
// to the lighthouse cli/index.js to use (e.g. from the npx cache).
// Usage: node scripts/shots-lighthouse.mjs <outDir> <path> [<path>...]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [out, ...paths] = process.argv.slice(2);
const PORT = 9333;
const browser = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
try {
  for (const path of paths) {
    const name = path === '/' ? 'home' : path.slice(1).replaceAll('/', '_');
    const file = `${out}/lh-${name}.json`;
    // Async on purpose: a blocking child would stop Playwright from draining Chromium's pipe.
    await new Promise((resolve) => {
      const child = spawn(
        process.execPath,
        [
          process.env.LIGHTHOUSE_CLI ?? 'node_modules/lighthouse/cli/index.js',
          `http://localhost:3000${path}`, `--port=${PORT}`,
          '--only-categories=performance,accessibility,best-practices,seo',
          '--output=json', `--output-path=${file}`, '--quiet',
        ],
        { stdio: 'inherit' },
      );
      child.on('exit', resolve);
    });
    const report = JSON.parse(readFileSync(file, 'utf8'));
    const c = report.categories;
    const a = report.audits;
    console.log(
      path,
      Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.round(v.score * 100)])),
      'LCP', a['largest-contentful-paint'].displayValue,
      'CLS', a['cumulative-layout-shift'].displayValue,
      'TBT', a['total-blocking-time'].displayValue,
    );
  }
} finally {
  await browser.close();
}
