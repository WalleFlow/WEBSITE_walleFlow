// Crawls the running site (default http://localhost:3000) from "/" and "/es", plus every route in
// the route table, following internal <a href> links. Fails on any non-200 response or href="#".
import { routing } from '../src/lib/i18n/routing.ts';

const BASE = new URL(process.env.LINKS_BASE_URL ?? 'http://localhost:3000');

const seeds = new Set(['/', '/es']);
for (const value of Object.values(routing.pathnames)) {
  seeds.add(value.en);
  seeds.add(value.es === '/' ? '/es' : `/es${value.es}`);
}

const queue = [...seeds];
const seen = new Set(queue);
const failures = [];
let checked = 0;

function normalize(href, from) {
  const url = new URL(href, new URL(from, BASE));
  if (url.origin !== BASE.origin) return null;
  url.hash = '';
  url.search = '';
  return url.pathname;
}

while (queue.length > 0) {
  const path = queue.shift();
  let response;
  try {
    response = await fetch(new URL(path, BASE), { redirect: 'manual' });
  } catch (error) {
    failures.push(`${path} -> request failed (${error.message})`);
    continue;
  }
  checked += 1;

  if (response.status !== 200) {
    failures.push(`${path} -> HTTP ${response.status}`);
    continue;
  }
  if (!(response.headers.get('content-type') ?? '').includes('text/html')) continue;

  const html = await response.text();
  for (const match of html.matchAll(/<a\b[^>]*?\shref=(["'])(.*?)\1/gi)) {
    const href = match[2];
    if (href === '#') {
      failures.push(`${path} -> dead link href="#"`);
      continue;
    }
    if (/^(mailto:|tel:|javascript:)/i.test(href)) continue;
    const target = normalize(href, path);
    if (target && !target.startsWith('/_next') && !seen.has(target)) {
      seen.add(target);
      queue.push(target);
    }
  }
}

if (failures.length > 0) {
  console.error(`Link check failed (${failures.length} problem(s), ${checked} URLs checked):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`Link check passed: ${checked} URLs checked, all returned 200.`);
