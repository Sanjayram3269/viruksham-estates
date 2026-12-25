# Production Migration Runbook

**Status:** REVIEW ONLY — Do not execute without explicit approval
**Production project:** svknmiwoqpoaeebwtngg
**Staging project:** viruksham-estates-staging (ref: tgwqzfadgtuwrrfexeyo)

---

## 1. Pre-Migration Checks

### 1.1 Verify Production Backup Availability

1. Open Supabase Dashboard → Project Settings → Database → Backups
2. Confirm PITR (Point-in-Time Recovery) is enabled
3. Note the latest backup timestamp
4. If PITR is unavailable, create a manual dump:
   - Requires Docker daemon running
   - Command: `supabase db dump --linked > backup-$(date +%Y%m%d).sql`
5. Verify backup includes all 15+ tables and data
6. Store backup in secure location outside Supabase

### 1.2 Verify Production Migration Status

```bash
supabase link --project-ref svknmiwoqpoaeebwtngg
supabase migration list --linked
```

Expected: 001-007 applied remotely; 008 local only.

### 1.3 Verify Production RLS Policies

Run in Dashboard SQL Editor:
```sql
SELECT tablename, policyname, cmd, roles, qual, with_check
FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename;
```

Confirm policies match staging (15 content tables + enquiries + operational tables).

### 1.4 Verify Production Function Privileges

Run in Dashboard SQL Editor:
```sql
SELECT p.proname, p.prosecdef,
  has_function_privilege('anon', 'public.' || p.proname || '()', 'EXECUTE') AS anon_exec,
  has_function_privilege('authenticated', 'public.' || p.proname || '()', 'EXECUTE') AS auth_exec,
  has_function_privilege('service_role', 'public.' || p.proname || '()', 'EXECUTE') AS service_exec
FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' AND p.proname IN (
  'is_admin', 'protect_enquiry_submission', 'queue_admin_event',
  'record_operational_change', 'process_notification_jobs', 'run_operational_automation'
);
```

### 1.5 Schedule Maintenance Window

- Recommended: 2-4 AM local time (lowest traffic)
- Notify stakeholders 24 hours in advance
- Prepare rollback script: `supabase/operations/rollback-008.sql`

---

## 2. Migration Application

### 2.1 Link to Production

```bash
supabase link --project-ref svknmiwoqpoaeebwtngg
```

### 2.2 Apply Migration 008

```bash
supabase db push
```

### 2.3 Verify Migration Applied

```bash
supabase migration list --linked
```

Expected: All 8 migrations show applied (local and remote match).

### 2.4 Run Worker Manually

In Dashboard SQL Editor:
```sql
SELECT public.run_operational_automation();
```

Expected result: `{"delivered":N, "failed":0, "run_id":"..."}`

### 2.5 Verify Notification Jobs

In Dashboard SQL Editor:
```sql
SELECT status, count(*) FROM public.notification_jobs GROUP BY status;
SELECT * FROM public.automation_runs ORDER BY started_at DESC LIMIT 1;
```

Expected: All jobs DELIVERED; 1 automation_run recorded.

---

## 3. Post-Migration Verification

### 3.1 Admin Smoke Test

1. Sign in as admin user
2. Navigate to /admin/projects
3. Create a new project (use valid enum: UPCOMING, LIVE, ONGOING, COMPLETED, or SOLD_OUT)
4. Edit the project title
5. Archive the project (set is_published=false first)
6. Restore the project
7. Delete the project
8. Verify all operations succeed

### 3.2 Public Smoke Test

1. Navigate to public enquiry form
2. Submit valid enquiry (name, email, phone, message, consent=true)
3. Verify success response
4. Submit enquiry with invalid phone → verify "Invalid enquiry fields" error
5. Submit 6 enquiries with same contact → verify 6th rejected with "Too many enquiries for this contact"

### 3.3 RLS Smoke Test

Run in Dashboard SQL Editor (as anon):
```sql
-- Should return 0 rows (RLS blocks)
SELECT count(*) FROM public.business_settings;
SELECT count(*) FROM public.enquiry_notes;
SELECT count(*) FROM public.enquiry_tasks;
```

### 3.4 Function Smoke Test

Run in Dashboard SQL Editor:
```sql
-- Should succeed
SELECT public.run_operational_automation();
-- Should fail (permission denied)
SELECT public.queue_admin_event('test', 'TEST', 'Title', 'Body', '/admin/test');
```

---

## 4. Monitoring (24-48 Hours)

### 4.1 Database Monitoring

Run daily in Dashboard SQL Editor:
```sql
-- Check automation runs growth
SELECT count(*) FROM public.automation_runs WHERE started_at > now() - interval '24 hours';

-- Check for failed notification jobs
SELECT count(*) FROM public.notification_jobs WHERE status = 'FAILED';

-- Check enquiry rate windows
SELECT count(*) FROM public.enquiry_rate_windows;
```

### 4.2 Application Monitoring

- Monitor application error logs for RLS violations
- Monitor for "permission denied" errors
- Monitor for "Invalid enquiry fields" errors (expected for bad input)
- Monitor for "Too many enquiries" errors (expected for rate limiting)

### 4.3 Alert Thresholds

| Metric | Threshold | Action |
|--------|-----------|--------|
| Failed notification jobs | > 0 | Investigate; check last_error column |
| Automation runs growth | > 1500/day | Consider reducing cron frequency |
| RLS violations | Any | Investigate immediately; potential security issue |
| Enquiry submission failures | > 5% of total | Check validation rules and rate limiting |

---

## 5. Rollback Criteria

Execute rollback if any of the following occur:

1. **RLS violation in production logs** — Security breach
2. **Worker function failure** — FAILED status in notification_jobs
3. **Migration apply error** — Database schema inconsistent
4. **Admin authorization failure** — Admin cannot access admin tables
5. **Public enquiry submission failure** — Public cannot submit enquiries
6. **Performance degradation** — Query times > 2x baseline

---

## 6. Rollback Procedure

### 6.1 Execute Rollback

In Dashboard SQL Editor, run `supabase/operations/rollback-008.sql`:

```sql
-- The rollback script drops all 008 objects and restores original enquiry policy
-- Review the script before executing
```

### 6.2 Verify Rollback

Run in Dashboard SQL Editor:
```sql
-- Verify original enquiry policy restored
SELECT with_check FROM pg_policies WHERE tablename = 'enquiries' AND policyname = 'Anyone may submit an enquiry with consent';

-- Verify operational tables dropped
SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN (
  'enquiry_rate_windows', 'enquiry_notes', 'enquiry_tasks', 'notification_preferences',
  'business_settings', 'notification_jobs', 'notifications', 'notification_attempts', 'automation_runs'
);

-- Verify original migrations still applied
SELECT version FROM supabase_migrations.schema_migrations ORDER BY version;
```

Expected: policy = `consent = true`; operational tables = 0; migrations 001-007 present.

### 6.3 Post-Rollback Smoke Tests

1. Submit public enquiry → verify success
2. Sign in as admin → verify access to projects
3. Verify no operational tables exist
4. Verify application functions without operational features

---

## 7. Cron Enable (Separate Approval Required)

### 7.1 Review Enable Script

File: `supabase/operations/enable-cron.sql`

### 7.2 Test in Staging First

1. Apply enable-cron.sql to staging
2. Monitor for 24 hours
3. Verify worker executes every minute
4. Check automation_runs growth rate

### 7.3 Apply to Production (if approved)

1. Run enable-cron.sql via Dashboard SQL Editor
2. Verify cron job created: `SELECT * FROM cron.job;`
3. Monitor for 24 hours

### 7.4 Cron Rollback

If needed, disable cron:
```sql
SELECT cron.unschedule('run-operational-automation');
```

---

## 8. Safety Invariants

- Production project (svknmiwoqpoaeebwtngg) must remain unlinked until explicit approval
- No production database changes without explicit approval
- No cron enable without separate approval
- No push or deploy without explicit approval
- Rollback script must be reviewed before execution
- Backup must be verified before any production apply
- All changes must be reversible via rollback script or PITR restore
- Test records must be cleaned up after verification
- No existing files modified without approval
- No credentials exposed in code or documentation
