// Invites a staff member and gives them the admin role.
// Usage: npm run admin:invite -- person@example.com ["Full Name"] [--role=editor]
// Reads NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and NEXT_PUBLIC_SITE_URL from the
// environment (loaded with --env-file=.env.local). It never prints any of their values.
import { createClient } from '@supabase/supabase-js';

const args = process.argv.slice(2);
const roleArg = args.find((a) => a.startsWith('--role='));
const role = roleArg ? roleArg.slice('--role='.length) : 'admin';
const [email, ...nameParts] = args.filter((a) => !a.startsWith('--'));
const fullName = nameParts.join(' ').trim() || null;

function fail(message) {
  console.error(`admin:invite: ${message}`);
  process.exit(1);
}

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('usage: npm run admin:invite -- <email> ["Full Name"] [--role=admin|editor]');
if (role !== 'admin' && role !== 'editor') fail('role must be admin or editor');

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const site = process.env.NEXT_PUBLIC_SITE_URL;
if (!url || !secret) fail('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local');
if (!site) fail('NEXT_PUBLIC_SITE_URL must be set in .env.local');

const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
const normalized = email.trim().toLowerCase();

const { data, error } = await supabase.auth.admin.inviteUserByEmail(normalized, {
  redirectTo: new URL('/admin/auth/callback', site).toString(),
  data: fullName ? { full_name: fullName } : undefined,
});

let userId = data?.user?.id;
if (error) {
  // Already registered: look the user up and only (re)assign the profile.
  if (!/already|registered|exists/i.test(error.message)) fail(`invite failed (${error.code ?? error.status ?? 'error'})`);
  for (let page = 1; !userId && page <= 20; page++) {
    const list = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (list.error) fail('could not list users');
    userId = list.data.users.find((u) => u.email?.toLowerCase() === normalized)?.id;
    if (list.data.users.length < 200) break;
  }
  if (!userId) fail('user exists but could not be found');
  console.log('admin:invite: user already existed; no email sent, profile updated.');
} else {
  console.log('admin:invite: invitation email sent.');
}

const { error: profileError } = await supabase
  .from('profiles')
  .upsert({ id: userId, email: normalized, full_name: fullName, role, is_active: true }, { onConflict: 'id' });
if (profileError) fail(`profile upsert failed (${profileError.code ?? 'error'})`);

console.log(`admin:invite: ${normalized} → role ${role}. They must set a password and enrol TOTP on first sign-in.`);
