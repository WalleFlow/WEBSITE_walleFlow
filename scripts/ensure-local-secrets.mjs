// Fills CRON_SECRET and IP_HASH_SALT in .env.local with random values, ONLY when they
// are missing or empty. Never prints any value: it only reports variable names.
// Usage: node scripts/ensure-local-secrets.mjs
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Reads a file, or returns '' when it does not exist (no separate existence check). */
function readOrEmpty(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if (error && error.code === 'ENOENT') return '';
    throw error;
  }
}

const envPath = fileURLToPath(new URL('../.env.local', import.meta.url));
const targets = ['CRON_SECRET', 'IP_HASH_SALT'];

const original = readOrEmpty(envPath);
const eol = original.includes('\r\n') ? '\r\n' : '\n';
const lines = original.length > 0 ? original.split(/\r?\n/) : [];
const filled = [];

for (const name of targets) {
  const index = lines.findIndex((line) => {
    const eq = line.indexOf('=');
    return eq !== -1 && line.slice(0, eq).trim() === name;
  });
  const value = randomBytes(32).toString('base64url');
  if (index === -1) {
    // Keep the file ending clean: insert before a trailing empty line.
    const insertAt =
      lines.length > 0 && lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
    lines.splice(insertAt, 0, `${name}=${value}`);
    filled.push(name);
    continue;
  }
  const current = lines[index]
    .slice(lines[index].indexOf('=') + 1)
    .trim()
    .replace(/^["']|["']$/g, '');
  if (current === '') {
    lines[index] = `${name}=${value}`;
    filled.push(name);
  }
}

if (filled.length > 0) {
  let output = lines.join(eol);
  if (!output.endsWith(eol)) output += eol;
  writeFileSync(envPath, output, { encoding: 'utf8', mode: 0o600 });
  console.log(`Filled in .env.local: ${filled.join(', ')}`);
} else {
  console.log('Nothing to do: CRON_SECRET and IP_HASH_SALT are already set.');
}
