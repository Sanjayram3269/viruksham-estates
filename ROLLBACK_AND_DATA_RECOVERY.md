# Rollback and Data Recovery Plan

**Status:** REVIEW ONLY — Do not execute without explicit approval and fresh backup
**Rollback script:** `supabase/operations/rollback-008.sql`

---

## 1. Rollback Script Line-by-Line Analysis

### 1.1 Triggers Dropped (5)

| Trigger | Table | Purpose |
|---------|-------|---------|
| validate_public_enquiry | enquiries | Validates public enquiry submissions (phone, email, required fields) |
| enquiry_audit | enquiries | Audit logging for enquiry changes |
| project_audit | projects | Audit logging for project changes |
| note_audit | enquiry_notes | Audit logging for note changes |
| task_audit | enquiry_tasks | Audit logging for task changes |

**Impact:** Audit logging and public enquiry validation removed. The original enquiry insert policy (WITH CHECK consent=true) is restored, but field validation trigger is gone.

### 1.2 Tables Dropped (9)

| Table | Foreign Keys | Data Lost |
|-------|-------------|-----------|
| notification_attempts | job_id → notification_jobs.id | All attempt records (including error messages) |
| notifications | job_id → notification_jobs.id, recipient_id → profiles.id | All in-app notifications |
| notification_jobs | recipient_id → profiles.id | All notification job records |
| automation_runs | None | All automation run history |
| notification_preferences | user_id → profiles.id | All user notification preferences |
| enquiry_tasks | enquiry_id → enquiries.id, assigned_to → profiles.id | All enquiry tasks |
| enquiry_notes | enquiry_id → enquiries.id, author_id → profiles.id | All enquiry notes |
| enquiry_rate_windows | None | All rate-limiting windows |
| business_settings | None | Business configuration (seeded in migration 008) |

**Impact:** All operational data created after migration 008 is permanently lost. No recovery possible after table drop.

### 1.3 Functions Dropped (8)

| Function | Type | Replaced By |
|----------|------|-------------|
| record_operational_change() | SECURITY DEFINER | None (removed) |
| protect_enquiry_submission() | SECURITY DEFINER | None (removed) |
| queue_admin_event(...) | SECURITY DEFINER | None (removed) |
| update_enquiry(...) | SECURITY INVOKER | None (removed) |
| process_notification_jobs(integer) | SECURITY DEFINER | None (removed) |
| run_operational_automation() | SECURITY DEFINER | None (removed) |
| duplicate_project(uuid) | SECURITY INVOKER | None (removed) |
| valid_timezone(text) | SECURITY INVOKER | None (removed) |

**Impact:** All operational functions removed. Application code that calls these functions will fail.

### 1.4 Indexes Dropped (1)

| Index | Table | Purpose |
|-------|-------|---------|
| enquiries_assigned | enquiries | Index on assigned_to column for efficient assignment queries |

### 1.5 Constraints Dropped (1)

| Constraint | Table | Definition |
|------------|-------|------------|
| archived_projects_private | projects | CHECK ((archived_at IS NULL) OR (is_published = false)) |

**Impact:** Archived projects could theoretically be published again (not a data loss, but a rule relaxation).

### 1.6 Columns Dropped from Existing Tables (5)

| Table | Column | Type | Data Lost |
|-------|--------|------|-----------|
| enquiries | priority | text (NORMAL/HIGH/URGENT) | All priority assignments |
| enquiries | assigned_to | uuid (→ profiles.id) | All assignment records |
| enquiries | source | text (WEBSITE/PHONE/etc.) | All source tracking |
| projects | archived_at | timestamptz | All archive timestamps |
| projects | model_url | text | All 3D model URLs |

### 1.7 Policy Restored (1)

| Policy | Table | New Definition |
|--------|-------|----------------|
| Anyone may submit an enquiry with consent | enquiries | WITH CHECK (consent = true) |

**Impact:** The original policy from migration 007 is restored. The new column constraints (status=NEW, priority=NORMAL, assigned_to IS NULL, source=WEBSITE) are removed. Public enquiries can set any status/priority/assignment/source.

---

## 2. Data Loss Summary

### 2.1 Complete Data Loss (entire tables)

If rollback is executed after migration 008 has been in use, the following data is **permanently lost**:

| Table | Data Type | Recovery |
|-------|-----------|----------|
| notification_attempts | Error messages, retry history, attempt timestamps | None after drop |
| notifications | In-app notification content, read/unread status | None after drop |
| notification_jobs | Job queue, delivery status, retry counts | None after drop |
| automation_runs | Worker execution history, delivered/failed counts | None after drop |
| notification_preferences | User notification settings (timezone, summary preferences) | None after drop |
| enquiry_tasks | Task titles, due dates, assignments, completion status | None after drop |
| enquiry_notes | Note content, author, timestamps | None after drop |
| enquiry_rate_windows | Rate-limiting windows | None after drop (but self-regenerating) |
| business_settings | Business configuration (name, contact, hours) | None after drop (but re-seedable) |

### 2.2 Partial Data Loss (column drops)

| Table | Column | Data Type | Recovery |
|-------|--------|-----------|----------|
| enquiries | priority | text | Lost; cannot recover priority assignments |
| enquiries | assigned_to | uuid | Lost; cannot recover assignment records |
| enquiries | source | text | Lost; cannot recover source tracking |
| projects | archived_at | timestamptz | Lost; cannot recover archive timestamps |
| projects | model_url | text | Lost; cannot recover 3D model URLs |

### 2.3 Data Preserved

| Table | Status | Notes |
|-------|--------|-------|
| projects | Preserved (minus 2 columns) | Title, description, status, location, etc. intact |
| enquiries | Preserved (minus 3 columns) | Name, email, phone, message, consent intact |
| project_media | Preserved | No changes by migration 008 |
| activity_logs | Preserved | No changes by migration 008 |
| customers | Preserved | No changes by migration 008 |
| sales | Preserved | No changes by migration 008 |
| site_visits | Preserved | No changes by migration 008 |
| construction_services | Preserved | No changes by migration 008 |
| company_timeline | Preserved | No changes by migration 008 |
| team_members | Preserved | No changes by migration 008 |
| testimonials | Preserved | No changes by migration 008 |
| journal_posts | Preserved | No changes by migration 008 |
| profiles | Preserved | No changes by migration 008 |
| followups | Preserved | No changes by migration 008 |
| enquiries (base columns) | Preserved | Name, email, phone, message, consent, status, created_at intact |

### 2.4 Enum Labels (Not Reversible)

Migration 008 added enum labels to `enquiry_status`: FOLLOW_UP, QUALIFIED, CLOSED, NOT_INTERESTED.

PostgreSQL cannot drop individual enum labels. These labels remain after rollback but are harmless when unused. No data loss, but schema is not fully reverted.

---

## 3. Data-Preserving Recovery Procedure

### 3.1 Pre-Rollback Data Export

Before executing rollback, export all operational data:

```sql
-- Export notification attempts (includes error messages)
COPY (SELECT * FROM public.notification_attempts) TO '/tmp/notification_attempts.csv' WITH CSV HEADER;

-- Export notifications
COPY (SELECT * FROM public.notifications) TO '/tmp/notifications.csv' WITH CSV HEADER;

-- Export notification jobs
COPY (SELECT * FROM public.notification_jobs) TO '/tmp/notification_jobs.csv' WITH CSV HEADER;

-- Export automation runs
COPY (SELECT * FROM public.automation_runs) TO '/tmp/automation_runs.csv' WITH CSV HEADER;

-- Export notification preferences
COPY (SELECT * FROM public.notification_preferences) TO '/tmp/notification_preferences.csv' WITH CSV HEADER;

-- Export enquiry tasks
COPY (SELECT * FROM public.enquiry_tasks) TO '/tmp/enquiry_tasks.csv' WITH CSV HEADER;

-- Export enquiry notes
COPY (SELECT * FROM public.enquiry_notes) TO '/tmp/enquiry_notes.csv' WITH CSV HEADER;

-- Export enquiry rate windows
COPY (SELECT * FROM public.enquiry_rate_windows) TO '/tmp/enquiry_rate_windows.csv' WITH CSV HEADER;

-- Export business settings
COPY (SELECT * FROM public.business_settings) TO '/tmp/business_settings.csv' WITH CSV HEADER;

-- Export enquiry extended columns
COPY (SELECT id, priority, assigned_to, source FROM public.enquiries WHERE priority IS NOT NULL OR assigned_to IS NOT NULL OR source IS NOT NULL) TO '/tmp/enquiry_extended.csv' WITH CSV HEADER;

-- Export project extended columns
COPY (SELECT id, archived_at, model_url FROM public.projects WHERE archived_at IS NOT NULL OR model_url IS NOT NULL) TO '/tmp/project_extended.csv' WITH CSV HEADER;
```

### 3.2 Alternative: Full Database Backup

Instead of CSV export, use Supabase PITR or manual dump:

```bash
# Manual dump (requires Docker)
supabase db dump --linked > backup-pre-rollback-$(date +%Y%m%d).sql
```

### 3.3 Post-Rollback Data Re-import (if needed)

After rollback, if operational features are re-enabled later:

1. Re-apply migration 008 (creates empty tables)
2. Re-import CSV data into new tables
3. Re-import enquiry extended columns (priority, assigned_to, source)
4. Re-import project extended columns (archived_at, model_url)
5. Re-create triggers and functions (included in migration 008)

### 3.4 Data-Preserving Rollback Procedure

**Step 1: Export all operational data** (see Section 3.1)

**Step 2: Verify export completeness**
- Count rows in each table before export
- Verify CSV files contain expected row counts

**Step 3: Execute rollback script**
- Run `supabase/operations/rollback-008.sql` via Dashboard SQL Editor
- Verify all objects dropped

**Step 4: Verify base data preserved**
- Check projects, enquiries, project_media, activity_logs still have data
- Check original enquiry policy restored

**Step 5: Store exports securely**
- Store CSV files and database dump in secure location
- Document export timestamp and row counts

**Step 6: Post-rollback verification**
- Run smoke tests (public enquiry, admin access)
- Verify application functions without operational features

---

## 4. Recovery Limitations

| Limitation | Description |
|------------|-------------|
| No point-in-time recovery for dropped tables | Once tables are dropped, data is gone unless backed up |
| PITR may have lag | PITR restore may not capture the latest 5-30 minutes of data |
| Manual dump requires Docker | Docker daemon must be running for `supabase db dump` |
| Enum labels not reversible | FOLLOW_UP, QUALIFIED, CLOSED, NOT_INTERESTED remain on enquiry_status |
| Function removal breaks application | Application code calling operational functions will fail after rollback |
| Trigger removal relaxes validation | Public enquiry validation trigger removed; only RLS policy remains |
| No automatic re-import | Data re-import must be done manually from CSV exports |

---

## 5. Rollback Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Data loss from operational tables | Certain | High | Export all data before rollback |
| Application errors from missing functions | Certain | Medium | Update application code or feature-flag operational features |
| Public enquiry validation gap | Certain | Low | RLS policy still enforces consent=true |
| Archived project rule relaxation | Certain | Low | Constraint removed; archived projects could be published |
| Enum label accumulation | Certain | None | Labels are harmless when unused |
| Incomplete rollback (partial failure) | Low | High | Run in transaction (BEGIN/COMMIT); verify all objects dropped |

---

## 6. Recommended Rollback Decision Matrix

| Scenario | Recommendation |
|----------|----------------|
| Migration apply fails mid-way | Execute rollback immediately; restore from backup if needed |
| Worker function fails in production | Investigate first; rollback only if unfixable |
| RLS violation detected | Investigate first; rollback if security breach confirmed |
| Performance degradation | Investigate first; rollback if unacceptable |
| Admin authorization failure | Investigate first; rollback if widespread |
| Public enquiry failure | Rollback immediately (critical path) |
| Single non-critical issue | Fix forward; do not rollback |

---

## 7. Summary

**Rollback safety:** The rollback script is well-structured and drops objects in foreign-key-safe order. It preserves base data in projects, enquiries, project_media, and activity_logs. It restores the original enquiry insert policy.

**Data at risk:** All operational data (9 tables) and 5 columns on existing tables. Total data loss is significant if rollback is executed after production use.

**Recommendation:** Always export operational data before rollback. Prefer PITR restore over manual rollback when possible. Test rollback in staging before production use.

**Data-preserving recovery:** Export all operational tables and extended columns to CSV before rollback. Store exports securely. Re-import after re-applying migration if needed.
