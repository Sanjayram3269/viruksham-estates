// Integration writes are opt-in and only permitted against a declared isolated target.
export function integrationBlockReason(env = process.env) {
  if (!env.TEST_SUPABASE_ANON_KEY || !env.TEST_SUPABASE_SERVICE_KEY) return 'BLOCKED: isolated TEST_SUPABASE_ANON_KEY and TEST_SUPABASE_SERVICE_KEY are required';
  if (env.TEST_SUPABASE_ISOLATED !== 'true') return 'BLOCKED: declare TEST_SUPABASE_ISOLATED=true for a disposable test instance';
  if (!env.TEST_SUPABASE_URL) return 'BLOCKED: explicit TEST_SUPABASE_URL is required';
  let url;
  try { url = new URL(env.TEST_SUPABASE_URL); } catch { return 'BLOCKED: TEST_SUPABASE_URL is invalid'; }
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && env.TEST_SUPABASE_PROJECT_REF !== url.hostname.split('.')[0]) return 'BLOCKED: hosted isolated instance requires matching TEST_SUPABASE_PROJECT_REF';
  if (env.PRODUCTION_SUPABASE_URL && new URL(env.PRODUCTION_SUPABASE_URL).origin === url.origin) return 'BLOCKED: test target matches production';
  return false;
}
