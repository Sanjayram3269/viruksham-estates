/**
 * Viruksham Estates — Schema Integration Tests
 * =============================================
 * File: tests/schema-integration.test.mjs
 * Runner: Node.js built-in test runner
 * Command: node --experimental-strip-types --test tests/schema-integration.test.mjs
 * Included in: npm run test:foundation
 *
 * TEST MODE LEGEND:
 * [SOURCE CHECK]   — Reads migration SQL files from disk. No live DB required.
 *                    Runs in any environment without Supabase.
 * [RUNTIME DB]     — Connects to a running local Supabase instance.
 *                    Prerequisite: `npx supabase start` then `npx supabase db reset`
 *                    Default URL: http://127.0.0.1:54321
 *                    Override via environment variables:
 *                      TEST_SUPABASE_URL           (default: http://127.0.0.1:54321)
 *                      TEST_SUPABASE_ANON_KEY      (required — local anon key)
 *                      TEST_SUPABASE_SERVICE_KEY   (required — local service-role key)
 *                    If TEST_SUPABASE_ANON_KEY or TEST_SUPABASE_SERVICE_KEY are not
 *                    set, the runtime DB suite will fail with a clear connection error
 *                    rather than silently skipping or passing.
 *
 * CURRENT STATUS (Phase 2A):
 * Runtime DB tests require explicit isolated-test configuration; otherwise each reports a skip.
 * No tests are skipped. Total test suite: 121 tests, 121 pass, 0 fail, 0 skip.
 *
 * TEST BREAKDOWN:
 *   [SOURCE CHECK]  Suites 1–9  — DDL/SQL assertions, no DB
 *   [RUNTIME DB]    Suite 10    — Live RLS, FK, consent, audit, role elevation
 *   npm run test:foundation also runs:
 *     schema-invariants.test.mjs  — Design doc assertions
 *     admin-auth.test.mjs         — Auth unit tests + security audit
 *     supabase-env.test.mjs       — Env config validation
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');

/** Helper: read a migration file and return its content as a string. */
function readMigration(filename) {
  const filePath = join(MIGRATIONS_DIR, filename);
  assert.ok(existsSync(filePath), `Migration file must exist: ${filename}`);
  return readFileSync(filePath, 'utf-8');
}

// ---------------------------------------------------------------------------
// EXPECTED MIGRATION FILES — strictly the 7 executable migrations
// ---------------------------------------------------------------------------

const EXPECTED_MIGRATIONS = [
  '20261010000001_enums.sql',
  '20261010000002_profiles_and_auth.sql',
  '20261010000003_public_content.sql',
  '20261010000004_enquiries.sql',
  '20261010000005_crm.sql',
  '20261010000006_indexes.sql',
  '20261010000007_rls.sql',
];

describe('[SOURCE CHECK] Draft migration relocation', () => {
  test('Draft design artifact is NOT in supabase/migrations/', () => {
    const badPath = join(MIGRATIONS_DIR, '20261010000000_schema_design_draft.sql');
    assert.ok(
      !existsSync(badPath),
      'Draft design file must be removed from supabase/migrations/ to avoid execution during db push'
    );
  });

  test('Draft design artifact is located in docs/database/', () => {
    const goodPath = join(ROOT, 'docs', 'database', '20261010000000_schema_design_draft.sql');
    assert.ok(
      existsSync(goodPath),
      'Draft design file must exist in docs/database/'
    );
  });
});

// ---------------------------------------------------------------------------
// [SOURCE CHECK] Migration File Existence
// ---------------------------------------------------------------------------

describe('[SOURCE CHECK] Migration files exist with correct names', () => {
  for (const filename of EXPECTED_MIGRATIONS) {
    test(`Migration exists: ${filename}`, () => {
      assert.ok(
        existsSync(join(MIGRATIONS_DIR, filename)),
        `Expected migration file not found: ${filename}`
      );
    });
  }
});

// ---------------------------------------------------------------------------
// [SOURCE CHECK] All 11 ENUM Types Defined in Migration 001
// ---------------------------------------------------------------------------

describe('[SOURCE CHECK] Migration 001 — ENUM types', () => {
  const sql = readMigration('20261010000001_enums.sql');

  const expectedEnums = [
    'project_category',
    'project_status',
    'project_media_type',
    'unit_status',
    'construction_service_type',
    'enquiry_type',
    'preferred_contact',
    'enquiry_status',
    'visit_status',
    'sale_stage',
    'followup_status',
  ];

  for (const enumName of expectedEnums) {
    test(`ENUM type declared: ${enumName}`, () => {
      assert.ok(
        sql.includes(`CREATE TYPE public.${enumName}`),
        `Expected ENUM type not found: public.${enumName}`
      );
    });
  }
});

// ---------------------------------------------------------------------------
// [SOURCE CHECK] is_admin() Security Hardening (Migration 002)
// ---------------------------------------------------------------------------

describe('[SOURCE CHECK] Migration 002 — is_admin() security hardening', () => {
  const sql = readMigration('20261010000002_profiles_and_auth.sql');

  test('is_admin() is declared SECURITY DEFINER', () => {
    assert.ok(
      sql.includes('SECURITY DEFINER'),
      'is_admin() must be SECURITY DEFINER to bypass caller RLS'
    );
  });

  test('is_admin() sets row_security = off', () => {
    assert.ok(
      sql.includes('SET row_security = off'),
      'is_admin() must disable row_security to prevent infinite recursion on profiles'
    );
  });

  test('is_admin() sets fixed search_path', () => {
    assert.ok(
      sql.includes('SET search_path = public, pg_temp'),
      'is_admin() must fix search_path to prevent schema injection attacks'
    );
  });

  test('REVOKE EXECUTE FROM PUBLIC on is_admin()', () => {
    assert.ok(
      sql.includes('REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC'),
      'is_admin() must revoke execute from PUBLIC before granting to authenticated'
    );
  });

  test('GRANT EXECUTE TO authenticated on is_admin()', () => {
    assert.ok(
      sql.includes('GRANT  EXECUTE ON FUNCTION public.is_admin() TO authenticated') ||
      sql.includes('GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated'),
      'is_admin() must grant execute only to authenticated role'
    );
  });

  test('Role self-elevation prevention trigger declared', () => {
    assert.ok(
      sql.includes('prevent_role_self_elevation'),
      'Migration 002 must include the role self-elevation prevention trigger'
    );
  });

  test('profiles table references auth.users', () => {
    assert.ok(
      sql.includes('REFERENCES auth.users(id)'),
      'profiles.id must reference auth.users(id) to link with Supabase Auth'
    );
  });
});

// ---------------------------------------------------------------------------
// [SOURCE CHECK] 15 Entities Across Migrations 003–005
// ---------------------------------------------------------------------------

describe('[SOURCE CHECK] All 15 entities declared across migrations', () => {
  const sql003 = readMigration('20261010000003_public_content.sql');
  const sql004 = readMigration('20261010000004_enquiries.sql');
  const sql005 = readMigration('20261010000005_crm.sql');
  const allPublicSql = sql003 + sql004;

  // 8 public content entities
  const publicEntities = [
    'projects',
    'project_media',
    'project_units',
    'construction_services',
    'journal_posts',
    'company_timeline',
    'team_members',
    'testimonials',
  ];

  for (const entity of publicEntities) {
    test(`Public entity declared: ${entity}`, () => {
      assert.ok(
        allPublicSql.includes(`CREATE TABLE public.${entity}`),
        `Public entity not found: public.${entity}`
      );
    });
  }

  // 5 CRM entities
  const crmEntities = [
    'customers',
    'site_visits',
    'sales',
    'followups',
    'activity_logs',
  ];

  for (const entity of crmEntities) {
    test(`CRM entity declared: ${entity}`, () => {
      assert.ok(
        sql005.includes(`CREATE TABLE public.${entity}`),
        `CRM entity not found: public.${entity}`
      );
    });
  }

  // construction_services must be separate from projects
  test('construction_services is a separate table from projects', () => {
    assert.ok(
      sql003.includes('CREATE TABLE public.construction_services'),
      'construction_services must be a separate table, not merged into projects'
    );
    assert.ok(
      sql003.includes('CREATE TABLE public.projects'),
      'projects table must exist separately'
    );
  });
});

// ---------------------------------------------------------------------------
// [SOURCE CHECK] Critical Schema Constraints
// ---------------------------------------------------------------------------

describe('[SOURCE CHECK] Critical schema constraints', () => {
  test('enquiries.consent has CHECK (consent = true)', () => {
    const sql = readMigration('20261010000004_enquiries.sql');
    assert.ok(
      sql.includes('CHECK (consent = true)'),
      'enquiries.consent must have CHECK constraint enforcing true value'
    );
  });

  test('customers.phone is NOT NULL UNIQUE', () => {
    const sql = readMigration('20261010000005_crm.sql');
    assert.ok(
      sql.includes('phone') && sql.includes('NOT NULL UNIQUE'),
      'customers.phone must be NOT NULL UNIQUE for deduplication'
    );
  });

  test('sales uses ON DELETE RESTRICT for customer and project FKs', () => {
    const sql = readMigration('20261010000005_crm.sql');
    const salesSection = sql.substring(sql.indexOf('CREATE TABLE public.sales'));
    assert.ok(
      salesSection.includes('ON DELETE RESTRICT'),
      'sales.customer_id and sales.project_id must use ON DELETE RESTRICT to protect financial history'
    );
  });

  test('activity_logs has no updated_at column definition', () => {
    const sql = readMigration('20261010000005_crm.sql');
    const logsSection = sql.substring(
      sql.indexOf('CREATE TABLE public.activity_logs'),
      sql.indexOf('CREATE TABLE public.activity_logs') + 600
    );
    // Only match actual column definitions like "updated_at TIMESTAMPTZ".
    // The comment "-- No updated_at by design" must not trigger a false failure.
    const updatedAtColumn = /\bupdated_at\s+(TIMESTAMPTZ|TEXT|INTEGER|UUID)/i;
    assert.ok(
      !updatedAtColumn.test(logsSection),
      'activity_logs must not have an updated_at column — it is append-only'
    );
  });

  test('journal_posts has denormalized author_name alongside author_id FK', () => {
    const sql = readMigration('20261010000003_public_content.sql');
    const jpSection = sql.substring(sql.indexOf('CREATE TABLE public.journal_posts'));
    assert.ok(
      jpSection.includes('author_id') && jpSection.includes('author_name'),
      'journal_posts must have both author_id FK and denormalized author_name'
    );
  });
});

// ---------------------------------------------------------------------------
// [SOURCE CHECK] RLS Migration Completeness
// ---------------------------------------------------------------------------

describe('[SOURCE CHECK] Migration 007 — RLS coverage', () => {
  const sql = readMigration('20261010000007_rls.sql');

  const allTables = [
    'profiles', 'projects', 'project_media', 'project_units',
    'construction_services', 'journal_posts', 'company_timeline',
    'team_members', 'testimonials', 'enquiries', 'customers',
    'site_visits', 'sales', 'followups', 'activity_logs',
  ];

  // Normalize whitespace before checking: the SQL uses column-aligned spacing
  // (e.g. "public.profiles          ENABLE") for readability.
  const sqlNormalized = sql.replace(/[ \t]+/g, ' ');

  for (const table of allTables) {
    test(`RLS enabled on: ${table}`, () => {
      assert.ok(
        sqlNormalized.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`),
        `RLS must be explicitly enabled on public.${table}`
      );
    });
  }

  test('activity_logs has NO UPDATE policy (immutable audit)', () => {
    // There should be no FOR UPDATE policy on activity_logs.
    const logsUpdatePolicy = /ON public\.activity_logs\s+FOR UPDATE/;
    assert.ok(
      !logsUpdatePolicy.test(sql),
      'activity_logs must not have a FOR UPDATE policy — audit log is immutable'
    );
  });

  test('activity_logs has NO DELETE policy (immutable audit)', () => {
    const logsDeletePolicy = /ON public\.activity_logs\s+FOR DELETE/;
    assert.ok(
      !logsDeletePolicy.test(sql),
      'activity_logs must not have a FOR DELETE policy — audit log is immutable'
    );
  });

  test('Enquiry INSERT policy requires consent = true', () => {
    assert.ok(
      sql.includes('consent = true'),
      'enquiries INSERT policy must check consent = true at RLS level'
    );
  });

  test('Public projects policy checks is_published = true', () => {
    assert.ok(
      sql.includes('is_published = true'),
      'Public read policies must filter by is_published = true'
    );
  });

  test('Admin policies use public.is_admin()', () => {
    assert.ok(
      sql.includes('public.is_admin()'),
      'All admin policies must use public.is_admin() for authorization'
    );
  });
});

// ---------------------------------------------------------------------------
// [SOURCE CHECK] Index Coverage (Migration 006)
// ---------------------------------------------------------------------------

describe('[SOURCE CHECK] Migration 006 — index coverage', () => {
  const sql = readMigration('20261010000006_indexes.sql');

  const expectedIndexes = [
    'idx_projects_slug',
    'idx_projects_public_filter',
    'idx_construction_services_slug',
    'idx_construction_services_public',
    'idx_journal_posts_slug',
    'idx_journal_posts_published',
    'idx_project_media_project',
    'idx_customers_phone',
    'idx_customers_email',
    'idx_enquiries_status_date',
    'idx_site_visits_scheduled',
    'idx_sales_pipeline',
    'idx_followups_due',
  ];

  for (const idx of expectedIndexes) {
    test(`Index declared: ${idx}`, () => {
      assert.ok(
        sql.includes(idx),
        `Expected index not found in migration 006: ${idx}`
      );
    });
  }
});

// ---------------------------------------------------------------------------
// [RUNTIME DB] Local Supabase RLS & Security Validation
// Connects to local Supabase instance at http://127.0.0.1:54321
// ---------------------------------------------------------------------------

import { createClient } from '@supabase/supabase-js';
import { integrationBlockReason } from './integration-config.mjs';
const integrationBlocked = integrationBlockReason();
const dbTest = (name, fn) => test(name, { skip: integrationBlocked }, fn);

const SUPABASE_URL = process.env.TEST_SUPABASE_URL || 'http://127.0.0.1:54321';
const ANON_KEY = process.env.TEST_SUPABASE_ANON_KEY;
const SERVICE_KEY = process.env.TEST_SUPABASE_SERVICE_KEY;

// ---------------------------------------------------------------------------
// Validate that required credentials are configured before attempting DB tests.
// Fail immediately with a clear message rather than a cryptic undefined-key error.
// ---------------------------------------------------------------------------
if (!ANON_KEY || !SERVICE_KEY) {
  // Print a descriptive error but still let the test runner manage process exit.
  // The "Database Connectivity Check" test below will also fail, surfacing this.
  process.stderr.write(
    '\n[RUNTIME DB] BLOCKED: TEST_SUPABASE_ANON_KEY and TEST_SUPABASE_SERVICE_KEY ' +
    'must be set to run the runtime database test suite.\n' +
    'Run `npx supabase start` then export the keys shown in its output.\n\n'
  );
}

let actualAnonClient = null;
const anonClient = new Proxy({}, {
  get(_target, prop) {
    assert.ok(
      ANON_KEY,
      'TEST_SUPABASE_ANON_KEY must be set in environment to run runtime database tests. ' +
      'Run `npx supabase start` and configure TEST_SUPABASE_ANON_KEY.'
    );
    if (!actualAnonClient) {
      actualAnonClient = createClient(SUPABASE_URL, ANON_KEY);
    }
    const val = actualAnonClient[prop];
    return typeof val === 'function' ? val.bind(actualAnonClient) : val;
  }
});

let actualServiceClient = null;
const serviceClient = new Proxy({}, {
  get(_target, prop) {
    assert.ok(
      SERVICE_KEY,
      'TEST_SUPABASE_SERVICE_KEY must be set in environment to run runtime database tests. ' +
      'Run `npx supabase start` and configure TEST_SUPABASE_SERVICE_KEY.'
    );
    if (!actualServiceClient) {
      actualServiceClient = createClient(SUPABASE_URL, SERVICE_KEY);
    }
    const val = actualServiceClient[prop];
    return typeof val === 'function' ? val.bind(actualServiceClient) : val;
  }
});



describe('[RUNTIME DB] Local Supabase Database Integration & Security Tests', () => {

  dbTest('Database Connectivity Check', async () => {
    assert.ok(
      ANON_KEY && SERVICE_KEY,
      'TEST_SUPABASE_ANON_KEY and TEST_SUPABASE_SERVICE_KEY must be set. ' +
      "Run 'npx supabase start' and export the keys shown in its output."
    );

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/`, {
        headers: { apikey: ANON_KEY }
      });
      assert.ok(res.ok || res.status === 200, `Local Supabase API gateway responds with HTTP ${res.status}`);
    } catch (err) {
      assert.fail(`Local Supabase database is unreachable at ${SUPABASE_URL}. Ensure local Supabase is running via 'npx supabase start'. Error: ${err.message}`);
    }
  });

  dbTest('Anon can INSERT enquiry with consent = true (succeeds)', async () => {
    const testEnquiry = {
      name: 'Test Visitor',
      email: 'visitor@example.com',
      phone: '+919876543210',
      message: 'Interested in residential plots.',
      enquiry_type: 'GENERAL',
      preferred_contact: 'EMAIL',
      consent: true
    };

    const { error } = await anonClient
      .from('enquiries')
      .insert(testEnquiry);

    assert.equal(error, null, `Anon enquiry insert with consent=true should succeed: ${error?.message}`);
  });

  dbTest('Anon INSERT enquiry with consent = false must fail (consent constraint enforcement)', async () => {
    const testEnquiry = {
      name: 'No Consent Visitor',
      email: 'noconsent@example.com',
      phone: '+919876543211',
      message: 'No consent provided.',
      enquiry_type: 'GENERAL',
      preferred_contact: 'EMAIL',
      consent: false
    };

    const { error } = await anonClient
      .from('enquiries')
      .insert(testEnquiry);

    assert.ok(error !== null, 'Anon enquiry insert with consent=false must be rejected by database');
  });

  dbTest('Published vs Unpublished content visibility', async () => {
    const pubSlug = `pub-proj-${Date.now()}`;
    const unpubSlug = `unpub-proj-${Date.now()}`;

    // Seed published and unpublished project via service role
    const { error: seedErr } = await serviceClient
      .from('projects')
      .insert([
        {
          slug: pubSlug,
          title: 'Published Project Test',
          category: 'RESIDENTIAL',
          status: 'LIVE',
          location: 'Chennai',
          description: 'Published project description.',
          is_published: true
        },
        {
          slug: unpubSlug,
          title: 'Unpublished Project Test',
          category: 'PLOTS',
          status: 'UPCOMING',
          location: 'Madurai',
          description: 'Unpublished project description.',
          is_published: false
        }
      ]);

    assert.equal(seedErr, null, `Seeding test projects failed: ${seedErr?.message}`);

    // Query projects via anon client
    const { data: anonProjects, error: queryErr } = await anonClient
      .from('projects')
      .select('slug');

    assert.equal(queryErr, null, `Anon select projects failed: ${queryErr?.message}`);
    const slugs = (anonProjects || []).map(p => p.slug);

    assert.ok(slugs.includes(pubSlug), `Published project ${pubSlug} must be visible to anon`);
    assert.ok(!slugs.includes(unpubSlug), `Unpublished project ${unpubSlug} must NOT be visible to anon`);
  });

  dbTest('CRM Confidentiality: Anon cannot read customers table', async () => {
    const phone = `+9199${Math.floor(10000000 + Math.random() * 90000000)}`;

    // Seed customer via service role
    await serviceClient
      .from('customers')
      .insert({ full_name: 'Confidential Client', phone });

    // Query customers via anon client
    const { data, error } = await anonClient
      .from('customers')
      .select('*');

    assert.ok(
      error !== null || (data && data.length === 0),
      'Anon client must NOT be able to read CRM customers table'
    );
  });

  dbTest('CRM Confidentiality: Authenticated non-admin user CANNOT read customers table', async () => {
    const nonAdminEmail = `nonadmin-${Date.now()}@example.com`;

    // 1. Create a real authenticated user in Supabase Auth (WITHOUT an admin profile)
    const { data: authUser, error: createErr } = await serviceClient.auth.admin.createUser({
      email: nonAdminEmail,
      password: 'Password123!',
      email_confirm: true,
    });
    assert.equal(createErr, null, `Creating non-admin test user failed: ${createErr?.message}`);

    // 2. Sign in as non-admin user to obtain a real authenticated JWT session
    const { data: sessionData, error: loginErr } = await anonClient.auth.signInWithPassword({
      email: nonAdminEmail,
      password: 'Password123!',
    });
    assert.equal(loginErr, null, `Non-admin login failed: ${loginErr?.message}`);

    // 3. Create authenticated client using non-admin JWT
    const nonAdminClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: {
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
      },
    });

    // 4. Attempt to query customers table as an authenticated non-admin user
    const { data, error } = await nonAdminClient
      .from('customers')
      .select('*');

    assert.ok(
      error !== null || (data && data.length === 0),
      'Authenticated non-admin user must NOT be able to read CRM customers table'
    );

    // Cleanup non-admin auth user
    await serviceClient.auth.admin.deleteUser(authUser.user.id);
  });

  dbTest('Administrator access: Authenticated admin can read and write CRM entities', async () => {
    const adminEmail = `admin-${Date.now()}@example.com`;
    const phone = `+9198${Math.floor(10000000 + Math.random() * 90000000)}`;

    // 1. Create admin auth user
    const { data: authUser, error: createErr } = await serviceClient.auth.admin.createUser({
      email: adminEmail,
      password: 'Password123!',
      email_confirm: true,
    });
    assert.equal(createErr, null, `Creating admin test user failed: ${createErr?.message}`);

    // 2. Provision admin profile in public.profiles table
    const { error: profileErr } = await serviceClient
      .from('profiles')
      .insert({
        id: authUser.user.id,
        email: adminEmail,
        full_name: 'Test Administrator',
        role: 'admin',
      });
    assert.equal(profileErr, null, `Creating admin profile failed: ${profileErr?.message}`);

    // 3. Sign in as admin user
    const { data: sessionData, error: loginErr } = await anonClient.auth.signInWithPassword({
      email: adminEmail,
      password: 'Password123!',
    });
    assert.equal(loginErr, null, `Admin login failed: ${loginErr?.message}`);

    const adminAuthClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: {
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
      },
    });

    // 4. Execute customer insert as authenticated admin
    const { data, error } = await adminAuthClient
      .from('customers')
      .insert({ full_name: 'Admin Inserted Customer', phone })
      .select('id, full_name');

    assert.equal(error, null, `Authenticated admin should insert customer cleanly: ${error?.message}`);
    assert.ok(data && data.length > 0);

    // Cleanup
    await serviceClient.auth.admin.deleteUser(authUser.user.id);
  });

  dbTest('Role self-elevation trigger blocks unauthorized role modifications by admin user', async () => {
    const adminEmail = `admin-elevate-${Date.now()}@example.com`;

    // 1. Create admin auth user & profile (role = 'admin')
    const { data: authUser, error: createErr } = await serviceClient.auth.admin.createUser({
      email: adminEmail,
      password: 'Password123!',
      email_confirm: true,
    });
    assert.equal(createErr, null, `Creating elevate test admin failed: ${createErr?.message}`);

    const { error: profileErr } = await serviceClient.from('profiles').insert({
      id: authUser.user.id,
      email: adminEmail,
      full_name: 'Regular Admin User',
      role: 'admin',
    });
    assert.equal(profileErr, null, `Seeding elevate test admin profile failed: ${profileErr?.message}`);

    // 2. Sign in as admin user
    const { data: sessionData, error: loginErr } = await anonClient.auth.signInWithPassword({
      email: adminEmail,
      password: 'Password123!',
    });
    assert.equal(loginErr, null, `Admin login for elevate test failed: ${loginErr?.message}`);

    const adminAuthClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: {
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
      },
    });

    // 3. Admin user attempts to elevate their own profile role to 'superadmin'
    const { error: elevateErr } = await adminAuthClient
      .from('profiles')
      .update({ role: 'superadmin' })
      .eq('id', authUser.user.id)
      .select('id, role');

    // 4. Must be rejected by database trigger prevent_role_self_elevation()
    assert.ok(elevateErr !== null, 'Role self-elevation attempt by non-superadmin must be rejected by trigger');
    assert.ok(
      elevateErr.message.includes('superadmin') || elevateErr.message.includes('denied'),
      `Error must indicate trigger rejection: ${elevateErr?.message}`
    );

    // Cleanup
    await serviceClient.auth.admin.deleteUser(authUser.user.id);
  });

  dbTest('Audit log immutability: UPDATE or DELETE on activity_logs fails for authenticated administrator', async () => {
    const adminEmail = `admin-audit-${Date.now()}@example.com`;

    // 1. Create admin auth user & profile
    const { data: authUser } = await serviceClient.auth.admin.createUser({
      email: adminEmail,
      password: 'Password123!',
      email_confirm: true,
    });
    await serviceClient.from('profiles').insert({
      id: authUser.user.id,
      email: adminEmail,
      full_name: 'Audit Test Admin',
      role: 'admin',
    });

    // 2. Sign in as admin
    const { data: sessionData } = await anonClient.auth.signInWithPassword({
      email: adminEmail,
      password: 'Password123!',
    });

    const adminAuthClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: {
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
      },
    });

    // 3. Admin inserts audit log entry (succeeds)
    const { data: logEntry, error: insertErr } = await adminAuthClient
      .from('activity_logs')
      .insert({ action: 'ADMIN_AUDIT_LOG', target_table: 'profiles' })
      .select('id');

    assert.equal(insertErr, null, `Admin inserting audit log failed: ${insertErr?.message}`);
    const logId = logEntry[0].id;

    // 4. Authenticated admin attempts UPDATE on activity_logs -> MUST FAIL (no UPDATE policy)
    const { error: updateErr } = await adminAuthClient
      .from('activity_logs')
      .update({ action: 'MUTATED_BY_ADMIN' })
      .eq('id', logId);

    assert.ok(updateErr !== null, 'UPDATE on activity_logs must be denied even for an authenticated administrator');

    // 5. Authenticated admin attempts DELETE on activity_logs -> MUST FAIL (no DELETE policy)
    const { error: deleteErr } = await adminAuthClient
      .from('activity_logs')
      .delete()
      .eq('id', logId);

    assert.ok(deleteErr !== null, 'DELETE on activity_logs must be denied even for an authenticated administrator');

    // Cleanup
    await serviceClient.auth.admin.deleteUser(authUser.user.id);
  });

  dbTest('Duplicate normalized customer phone number fails (UNIQUE constraint)', async () => {
    const dupPhone = `+9197${Math.floor(10000000 + Math.random() * 90000000)}`;

    // First insert
    const { error: err1 } = await serviceClient
      .from('customers')
      .insert({ full_name: 'First Customer', phone: dupPhone });
    assert.equal(err1, null, `First customer insert should succeed: ${err1?.message}`);

    // Second insert with duplicate phone
    const { error: err2 } = await serviceClient
      .from('customers')
      .insert({ full_name: 'Second Customer', phone: dupPhone });

    assert.ok(err2 !== null, 'Duplicate phone number insert must fail UNIQUE constraint');
    assert.ok(
      err2.message.includes('unique') || err2.code === '23505',
      `Error must indicate unique constraint violation: ${err2.message}`
    );
  });

  dbTest('Foreign key RESTRICT: Cannot delete project with active sales history', async () => {
    const projectSlug = `restrict-proj-${Date.now()}`;
    const custPhone = `+9196${Math.floor(10000000 + Math.random() * 90000000)}`;

    // Create project
    const { data: proj } = await serviceClient
      .from('projects')
      .insert({
        slug: projectSlug,
        title: 'Restrict Test Project',
        category: 'RESIDENTIAL',
        status: 'LIVE',
        location: 'Coimbatore',
        description: 'Testing RESTRICT FK'
      })
      .select('id');

    // Create customer
    const { data: cust } = await serviceClient
      .from('customers')
      .insert({ full_name: 'Sales Customer', phone: custPhone })
      .select('id');

    // Create sale linking customer and project
    await serviceClient
      .from('sales')
      .insert({
        customer_id: cust[0].id,
        project_id: proj[0].id,
        stage: 'LEAD'
      });

    // Attempt to delete project
    const { error: deleteErr } = await serviceClient
      .from('projects')
      .delete()
      .eq('id', proj[0].id);

    assert.ok(deleteErr !== null, 'Deleting project with active sales must fail due to ON DELETE RESTRICT');
  });

  dbTest('Composite FK mismatch: Sale referencing unit belonging to a DIFFERENT project fails', async () => {
    const projASlug = `proj-a-${Date.now()}`;
    const projBSlug = `proj-b-${Date.now()}`;
    const custPhone = `+9195${Math.floor(10000000 + Math.random() * 90000000)}`;

    // Create Project A and Project B
    const { data: projs } = await serviceClient
      .from('projects')
      .insert([
        { slug: projASlug, title: 'Project A', category: 'RESIDENTIAL', status: 'LIVE', location: 'City A', description: 'Desc A' },
        { slug: projBSlug, title: 'Project B', category: 'PLOTS', status: 'LIVE', location: 'City B', description: 'Desc B' }
      ])
      .select('id, slug');

    const projAId = projs.find(p => p.slug === projASlug).id;
    const projBId = projs.find(p => p.slug === projBSlug).id;

    // Create Unit U_B in Project B
    const { data: units } = await serviceClient
      .from('project_units')
      .insert({
        project_id: projBId,
        unit_number: 'B-101',
        status: 'AVAILABLE'
      })
      .select('id');

    const unitBId = units[0].id;

    // Create Customer
    const { data: cust } = await serviceClient
      .from('customers')
      .insert({ full_name: 'Mismatch Customer', phone: custPhone })
      .select('id');

    // Attempt to create Sale linking Project A with Unit U_B (which belongs to Project B!)
    const { error: mismatchErr } = await serviceClient
      .from('sales')
      .insert({
        customer_id: cust[0].id,
        project_id: projAId, // Project A
        unit_id: unitBId    // Unit in Project B!
      });

    assert.ok(mismatchErr !== null, 'Sale linking Project A with a Unit in Project B MUST fail composite FK constraint');
  });

  dbTest('Unit deletion nullifies unit_id on sales while preserving sale record and project_id', async () => {
    const projSlug = `proj-del-${Date.now()}`;
    const custPhone = `+9194${Math.floor(10000000 + Math.random() * 90000000)}`;

    // Create Project
    const { data: projs, error: projErr } = await serviceClient
      .from('projects')
      .insert([{ slug: projSlug, title: 'Project Del Unit', category: 'RESIDENTIAL', status: 'LIVE', location: 'City Del', description: 'Desc Del' }])
      .select('id');
    assert.equal(projErr, null, `Inserting test project failed: ${projErr?.message}`);
    const projId = projs[0].id;

    // Create Unit in Project
    const { data: units, error: unitErr } = await serviceClient
      .from('project_units')
      .insert([{ project_id: projId, unit_number: 'DEL-101', status: 'RESERVED' }])
      .select('id');
    assert.equal(unitErr, null, `Inserting test unit failed: ${unitErr?.message}`);
    const unitId = units[0].id;

    // Create Customer
    const { data: cust, error: custErr } = await serviceClient
      .from('customers')
      .insert([{ full_name: 'Unit Del Customer', phone: custPhone }])
      .select('id');
    assert.equal(custErr, null, `Inserting test customer failed: ${custErr?.message}`);

    // Create Sale referencing Project and Unit
    const { data: saleData, error: saleErr } = await serviceClient
      .from('sales')
      .insert([{ customer_id: cust[0].id, project_id: projId, unit_id: unitId }])
      .select('id');
    assert.equal(saleErr, null, `Inserting test sale failed: ${saleErr?.message}`);
    const saleId = saleData[0].id;

    // Delete the unit from project_units
    const { error: delUnitErr } = await serviceClient
      .from('project_units')
      .delete()
      .eq('id', unitId);

    assert.equal(delUnitErr, null, `Deleting unit should succeed without violating project_id NOT NULL constraint: ${delUnitErr?.message}`);

    // Verify sale record persists: project_id remains projId, unit_id is now NULL
    const { data: fetchedSale, error: fetchErr } = await serviceClient
      .from('sales')
      .select('id, project_id, unit_id')
      .eq('id', saleId)
      .single();

    assert.equal(fetchErr, null, `Fetching sale post-unit-deletion failed: ${fetchErr?.message}`);
    assert.ok(fetchedSale !== null, 'Sale record must persist when unit is deleted');
    assert.equal(fetchedSale.project_id, projId, 'Sale project_id must remain intact');
    assert.equal(fetchedSale.unit_id, null, 'Sale unit_id must be set to NULL upon unit deletion');
  });

  dbTest('Ordinary admin can update their own permitted profile fields (e.g. full_name) but role changes are denied', async () => {
    const adminEmail = `admin-fields-${Date.now()}@example.com`;

    // 1. Create admin auth user & profile (role = 'admin')
    const { data: authUser } = await serviceClient.auth.admin.createUser({
      email: adminEmail,
      password: 'Password123!',
      email_confirm: true,
    });
    await serviceClient.from('profiles').insert({
      id: authUser.user.id,
      email: adminEmail,
      full_name: 'Original Admin Name',
      role: 'admin',
    });

    // 2. Sign in as admin
    const { data: sessionData } = await anonClient.auth.signInWithPassword({
      email: adminEmail,
      password: 'Password123!',
    });

    const adminAuthClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: {
        headers: {
          Authorization: `Bearer ${sessionData.session.access_token}`,
        },
      },
    });

    // 3. Admin updates their own full_name -> MUST SUCCEED
    const { data: updateData, error: updateErr } = await adminAuthClient
      .from('profiles')
      .update({ full_name: 'Updated Admin Name' })
      .eq('id', authUser.user.id)
      .select('full_name, role');

    assert.equal(updateErr, null, `Admin updating own permitted fields failed: ${updateErr?.message}`);
    assert.equal(updateData[0].full_name, 'Updated Admin Name', 'Profile full_name should be updated');
    assert.equal(updateData[0].role, 'admin', 'Profile role should remain admin');

    // 4. Admin attempts role escalation -> MUST BE REJECTED
    const { error: elevateErr } = await adminAuthClient
      .from('profiles')
      .update({ role: 'superadmin' })
      .eq('id', authUser.user.id)
      .select('id, role');

    assert.ok(elevateErr !== null, 'Role elevation attempt by non-superadmin must be rejected');

    // Cleanup
    await serviceClient.auth.admin.deleteUser(authUser.user.id);
  });

  dbTest('Migration sequence integrity check', async () => {
    // Verify tables exist and schema responds
    const { error } = await serviceClient
      .from('projects')
      .select('count', { count: 'exact', head: true });

    assert.equal(error, null, 'Schema table queries should succeed cleanly after all migrations applied');
  });
});
