// Lighthouse (4 categories) against the running production server, through a Chromium launched by
// Playwright (npx lighthouse cannot spawn Chrome from this path). Set LIGHTHOUSE_CLI to the
// lighthouse cli/index.js to use (e.g. from the npx cache).
// Usage: node scripts/shots-lighthouse.mjs <outDir> <path> [<path>...]
// Env: PORT (server, default 3000) · LH_PRESET=desktop (default: mobile) · LH_RUNS (default 1).
// With several runs it prints each run and the median of every metric per path.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [out, ...paths] = process.argv.slice(2);
const DEBUG_PORT = 9333;
const SERVER_PORT = Number(process.env.PORT ?? 3000);
// LH_ORIGIN measures a deployed site instead of the local server (e.g. the production URL).
const ORIGIN = (process.env.LH_ORIGIN ?? `http://localhost:${SERVER_PORT}`).replace(/[/]$/, "");
const PRESET = process.env.LH_PRESET === 'desktop' ? 'desktop' : 'mobile';
const RUNS = Math.max(1, Number(process.env.LH_RUNS ?? 1));

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const browser = await chromium.launch({ args: [`--remote-debugging-port=${DEBUG_PORT}`] });
try {
  for (const path of paths) {
    const name = path === '/' ? 'home' : path.slice(1).replaceAll('/', '_');
    const rows = [];
    for (let run = 1; run <= RUNS; run += 1) {
      const file = `${out}/lh-${PRESET}-${name}${RUNS > 1 ? `-${run}` : ''}.json`;
      // Async on purpose: a blocking child would stop Playwright from draining Chromium's pipe.
      await new Promise((resolve) => {
        const child = spawn(
          process.execPath,
          [
            process.env.LIGHTHOUSE_CLI ?? 'node_modules/lighthouse/cli/index.js',
            `${ORIGIN}${path}`,
            `--port=${DEBUG_PORT}`,
            ...(PRESET === 'desktop' ? ['--preset=desktop'] : []),
            '--only-categories=performance,accessibility,best-practices,seo',
            '--output=json',
            `--output-path=${file}`,
            '--quiet',
          ],
          { stdio: 'inherit' },
        );
        child.on('exit', resolve);
      });
      const report = JSON.parse(readFileSync(file, 'utf8'));
      const c = report.categories;
      const a = report.audits;
      const row = {
        perf: Math.round(c.performance.score * 100),
        a11y: Math.round(c.accessibility.score * 100),
        bp: Math.round(c['best-practices'].score * 100),
        seo: Math.round(c.seo.score * 100),
        lcp: a['largest-contentful-paint'].numericValue,
        cls: a['cumulative-layout-shift'].numericValue,
        tbt: a['total-blocking-time'].numericValue,
        fcp: a['first-contentful-paint'].numericValue,
      };
      rows.push(row);
      console.log(
        `${PRESET} ${path} run ${run}:`,
        `perf ${row.perf} a11y ${row.a11y} bp ${row.bp} seo ${row.seo}`,
        `LCP ${Math.round(row.lcp)}ms CLS ${row.cls.toFixed(3)} TBT ${Math.round(row.tbt)}ms FCP ${Math.round(row.fcp)}ms`,
      );
    }
    if (RUNS > 1) {
      const pick = (key) => rows.map((row) => row[key]);
      const fmt = (key, digits = 0) =>
        `${median(pick(key)).toFixed(digits)} [${Math.min(...pick(key)).toFixed(digits)}–${Math.max(...pick(key)).toFixed(digits)}]`;
      console.log(
        `MEDIAN ${PRESET} ${path}:`,
        `perf ${fmt('perf')} a11y ${fmt('a11y')} bp ${fmt('bp')} seo ${fmt('seo')}`,
        `LCP ${fmt('lcp')}ms CLS ${fmt('cls', 3)} TBT ${fmt('tbt')}ms`,
      );
    }
  }
} finally {
  await browser.close();
}
