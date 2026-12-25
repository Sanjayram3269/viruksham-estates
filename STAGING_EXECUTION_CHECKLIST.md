# Staging Execution Checklist
## Migration 018–022 Application to Staging

### Prerequisites

- [ ] Obtain staging Supabase project credentials (URL, publishable key, service_role key)
- [ ] Obtain database password for pg_dump backup
- [ ] Verify staging database is accessible via Supabase CLI
- [ ] Confirm Docker is available (for pg_dump container if needed)
- [ ] Ensure staging is NOT production
- [ ] Verify no active users on staging during migration window

### Step 1: Pre-Migration Backup

- [ ] Run `supabase db dump --linked --file backup_staging_pre_phase5.sql`
- [ ] Verify backup file size > 0 (should be hundreds of KB, not 3KB)
- [ ] Verify backup contains CREATE TABLE, INSERT statements
- [ ] Store backup in secure location (not in git)
- [ ] Test restore on disposable database (optional but recommended)
- [ ] Document backup timestamp and file hash

### Step 2: Verify Migration Idempotency

For each migration 018-022:
- [ ] Confirm `DROP CONSTRAINT IF EXISTS` for constraint changes
- [ ] Confirm `CREATE POLICY IF NOT EXISTS` or `DROP POLICY IF EXISTS` before CREATE
- [ ] Confirm `CREATE INDEX IF NOT EXISTS` for index changes
- [ ] Confirm `ADD COLUMN IF NOT EXISTS` for column changes
- [ ] Verify policy names don't conflict with existing policies

### Step 3: Apply Migrations in Sequence

- [ ] Apply migration 018: `supabase migration up --linked --file 20261224000018_customer_portal_rls.sql`
- [ ] Verify: `SELECT * FROM public.profiles WHERE role = 'customer'` (should be empty initially)
- [ ] Verify: `SELECT * FROM pg_policies WHERE tablename IN ('profiles', 'customers')`
- [ ] Apply migration 019: `supabase migration up --linked --file 20261224000019_enquiry_customer_linkage.sql`
- [ ] Verify: `SELECT customer_id FROM public.enquiries WHERE customer_id IS NOT NULL` (should be empty initially)
- [ ] Verify: `SELECT * FROM pg_indexes WHERE indexname = 'idx_enquiries_customer_id'`
- [ ] Apply migration 020: `supabase migration up --linked --file 20261224000020_site_visit_customer_rls.sql`
- [ ] Verify: `SELECT * FROM pg_policies WHERE tablename = 'site_visits'`
- [ ] Apply migration 021: `supabase migration up --linked --file 20261224000021_project_customer_access.sql`
- [ ] Verify: No schema changes (no tables modified)
- [ ] Apply migration 022: `supabase migration up --linked --file 20261224000022_consent_customer_rls.sql`
- [ ] Verify: `SELECT * FROM pg_policies WHERE tablename IN ('consent_records', 'notification_jobs')`

### Step 4: Verify RLS Policies

- [ ] Confirm all new policies appear in `pg_policies`
- [ ] Confirm existing admin policies are still present
- [ ] Confirm no policy name conflicts
- [ ] Confirm `is_admin()` function still works

### Step 5: Create Test Accounts

- [ ] Create Customer A account (email: customer-a@test.invalid)
- [ ] Create Customer B account (email: customer-b@test.invalid)
- [ ] Create Admin account (email: admin@test.invalid)
- [ ] Verify profiles created with correct roles
- [ ] Verify customer records linked correctly

### Step 6: Execute RLS Tests

- [ ] Run two-customer JWT RLS test script (see TWO_CUSTOMER_RLS_TEST_SCRIPT.md)
- [ ] Record all results in test evidence document
- [ ] Mark any test as NOT EXECUTED if it cannot be run

### Step 7: Post-Migration Verification

- [ ] Run `npm run typecheck` — must pass
- [ ] Run `npm run build` — must pass
- [ ] Run `node --test tests/phase4-blocker-resolution.test.mjs` — must pass
- [ ] Run `node --test tests/schema-integration.test.mjs` — must pass
- [ ] Run `npm run lint` — document pre-existing vs new issues

### Step 8: Rollback Plan (if needed)

- [ ] Drop all 5 new RLS policy sets (018, 019, 020, 022)
- [ ] Revert constraint changes (018 profiles_role_check)
- [ ] Revert trigger changes (018 prevent_role_self_elevation)
- [ ] Drop customer_id column (019)
- [ ] Drop index (019)
- [ ] Restore from pre-migration backup if needed

### Step 9: Sign-Off

- [ ] Security review completed
- [ ] All tests executed and results documented
- [ ] Backup verified and restorable
- [ ] Migration approval documented
- [ ] Ready for production (after separate authorization)