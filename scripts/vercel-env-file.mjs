#!/usr/bin/env node
/**
 * Writes `.env.vercel-import` (git-ignored) with only the server secrets that Vercel needs,
 * copied from `.env.local`. Values are never printed. Import the file in
 * Vercel → Settings → Environment Variables → "Import .env", then delete it.
 *
 *   node scripts/vercel-env-file.mjs
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const SOURCE = '.env.local';
const TARGET = '.env.vercel-import';
const NAMES = [
  'SUPABASE_SECRET_KEY',
  'CRON_SECRET',
  'IP_HASH_SALT',
  'NEXT_PUBLIC_TURNSTILE_SITE_KEY',
  'TURNSTILE_SECRET_KEY',
  'RESEND_API_KEY',
  'META_CAPI_ACCESS_TOKEN',
  'TIKTOK_EVENTS_ACCESS_TOKEN',
];

if (!existsSync(SOURCE)) {
  console.error(`${SOURCE} not found.`);
  process.exit(1);
}

const found = new Map();
for (const line of readFileSync(SOURCE, 'utf8').split(/\r?\n/)) {
  const match = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
  if (!match) continue;
  const [, name, raw] = match;
  if (!NAMES.includes(name)) continue;
  const value = raw.trim().replace(/^(['"])(.*)\1$/, '$2');
  if (value) found.set(name, value);
}

const lines = NAMES.filter((name) => found.has(name)).map((name) => `${name}=${found.get(name)}`);
writeFileSync(TARGET, `${lines.join('\n')}\n`, { mode: 0o600 });

for (const name of NAMES) {
  console.log(`${found.has(name) ? 'included' : 'missing '}  ${name}`);
}
console.log(`\nWrote ${TARGET} (${lines.length} variables). Import it in Vercel and delete it afterwards.`);
