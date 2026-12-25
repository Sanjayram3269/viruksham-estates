// Creates disposable test users for CI against an ephemeral local Supabase instance.
// Credentials are random per run and written to $GITHUB_ENV; they are never printed.
import { appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const url = process.env.TEST_SUPABASE_URL;
const serviceKey = process.env.TEST_SUPABASE_SERVICE_KEY;
if (!url || !serviceKey) {
  throw new Error('TEST_SUPABASE_URL and TEST_SUPABASE_SERVICE_KEY are required');
}
if (process.env.TEST_SUPABASE_ISOLATED !== 'true') {
  throw new Error('TEST_SUPABASE_ISOLATED=true is required');
}
const host = new URL(url).hostname;
if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) {
  throw new Error('CI test users can only be created on local Supabase');
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function createUser(email, password) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data?.user) {
    throw new Error(`Could not create test user: ${error?.message ?? 'unknown error'}`);
  }
  return data.user;
}

const stamp = Date.now();
const suffix = randomBytes(4).toString('hex');
const adminEmail = `ci-admin-${stamp}-${suffix}@example.invalid`;
const nonadminEmail = `ci-nonadmin-${stamp}-${suffix}@example.invalid`;
const adminPassword = randomBytes(24).toString('base64url');
const nonadminPassword = randomBytes(24).toString('base64url');

const adminUser = await createUser(adminEmail, adminPassword);
const { error: profileError } = await admin.from('profiles').insert({
  id: adminUser.id,
  email: adminEmail,
  full_name: 'CI Admin',
  role: 'admin',
});
if (profileError) {
  throw new Error(`Could not create admin profile: ${profileError.message}`);
}

const nonadminUser = await createUser(nonadminEmail, nonadminPassword);
const { error: registerError } = await admin.rpc('register_customer', {
  p_auth_user_id: nonadminUser.id,
  p_email: nonadminEmail,
  p_full_name: 'CI Non-admin',
  p_phone: `+91 9${String(stamp).slice(-9)}`,
});
if (registerError) {
  throw new Error(`Could not register non-admin test customer: ${registerError.message}`);
}

const envLines = [
  `TEST_ADMIN_EMAIL=${adminEmail}`,
  `TEST_ADMIN_PASSWORD=${adminPassword}`,
  `TEST_NONADMIN_EMAIL=${nonadminEmail}`,
  `TEST_NONADMIN_PASSWORD=${nonadminPassword}`,
];

if (process.env.GITHUB_ENV) {
  appendFileSync(process.env.GITHUB_ENV, `${envLines.join('\n')}\n`);
} else {
  process.stdout.write(`${envLines.join('\n')}\n`);
}

console.log('Created disposable CI test users.');
