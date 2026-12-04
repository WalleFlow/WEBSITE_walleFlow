import { existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

/**
 * Global teardown: safety net that removes every lead left by the contact e2e tests
 * (@e2e.walleflow.test). Each test also removes its own leads and rate-limit hits.
 */
export default async function teardown() {
  if (!process.env.SUPABASE_SECRET_KEY && existsSync('.env.local')) process.loadEnvFile('.env.local');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return;
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await db.from('leads').delete().like('email', '%@e2e.walleflow.test');
  if (error) console.error('[e2e teardown] could not remove test leads', error.code);
}
