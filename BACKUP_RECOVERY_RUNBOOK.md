# Viruksham Estates — Staging Backup and Recovery Runbook
## Project: viruksham-estates-staging (tgwqzfadgtuwrrfexeyo)
## Generated: December 23, 2026

## 1. Backup Creation

### 1.1 Method: Supabase CLI `db dump --remote`

**Prerequisites:**
- Database password from Supabase dashboard
- Session pooler connection string (IPv4-friendly)
- Supabase CLI v2.122.0 installed

**Connection String (from dashboard → Connect → Session pooler):**
```
postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
```

**Role-only dump (users/roles):**
```bash
supabase db dump --remote="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres" -f roles.sql --role-only
```

**Schema dump (tables/indexes/policies/functions):**
```bash
supabase db dump --remote="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres" -f schema.sql
```

**Data dump (rows in public tables, excluding Supabase managed schemas):**
```bash
supabase db dump --remote="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres" -f data.sql --use-copy --data-only \
  -x storage.buckets_vectors \
  -x storage.vector_indexes \
  -x storage.buckets_analytics
```

**All three dumps in one directory:**
```bash
export DIR="backup-$(date +%Y%m%dT%H%M%S)" && mkdir -p "$DIR"
supabase db dump --remote="CONNECTION_STRING" -f "$DIR/roles.sql" --role-only
supabase db dump --remote="CONNECTION_STRING" -f "$DIR/schema.sql"
supabase db dump --remote="CONNECTION_STRING" -f "$DIR/data.sql" --use-copy --data-only \
  -x storage.buckets_vectors -x storage.vector_indexes -x storage.buckets_analytics
```

### 1.2 Method: Direct `pg_dump` (single archive file)

**Prerequisites:**
- `pg_dump` installed (v17+, matching remote PG version)
- Direct connection string from dashboard → Connect

**Archive-format dump (recommended for restores):**
```bash
export DB_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"
pg_dump "$DB_URL" \
  --format=custom \
  --schema=public \
  --file=backup.dump
```

**Plain-text dump (human-readable, pipeable):**
```bash
pg_dump "$DB_URL" \
  --no-owner \
  --no-privileges \
  --exclude-schema=extensions \
  --exclude-schema=graphql \
  --exclude-schema=graphql_public \
  --exclude-schema=realtime \
  --exclude-schema=graphql_public \
  --exclude-schema=supabase_functions \
  --exclude-schema=vault \
  --exclude-schema=pgsodium \
  --exclude-schema=pgsodium_masks \
  --exclude-schema=net \
  --exclude-schema=cron \
  --exclude-schema=_realtime \
  --exclude-schema=_analytics \
  | gzip > backup.sql.gz
```

### 1.3 What the Backup Includes

| Component | Included | Notes |
|-----------|----------|-------|
| Tables (public schema) | ✅ All 36+ tables | Including consent_records, site_visit_reminders, lead_alerts, etc. |
| Indexes | ✅ All indexes | Including partial unique indexes on consent_records |
| Functions | ✅ All 16+ functions | Including has_marketing_consent, increment_sent_count |
| RLS Policies | ✅ All pg_policy entries | Visible in backup metadata |
| Triggers | ✅ All triggers | On tables like site_visits, notifications |
| Enums | ✅ All custom enums | consent_channel, consent_purpose, consent_status |
| Data (rows) | ✅ Public table rows | Excludes auth.users, storage objects, metadata |
| Supabase managed schemas | ❌ Excluded | auth, storage, realtime, graphql, graphql_public |
| Custom roles | ❌ Excluded | Requires separate roles.sql restore |
| Extension schemas | ❌ Excluded | pgvector, pgcrypto, etc. if enabled |

### 1.4 What the Backup Excludes

- auth.identities, auth.sessions, auth.refresh_tokens
- storage.buckets, storage.objects
- supabase_functions, supabase_migrations internal tables
- realtime channel configurations
- graphql schemas
- pgsodium encryption materials
- cron job definitions
- Vector extensions data
- Any data in excluded schemas

### 1.5 Validation

**Verify archive integrity (pg_format=custom):**
```bash
pg_restore --list backup.dump
```
Should show all tables, functions, and types without errors.

**Verify plain-text backup:**
```bash
pg_dump --schema=public --no-owner --no-privileges "CONNECTION_STRING" | head -5
```
Should output CREATE TABLE statements without errors.

**Count expected objects:**
- Tables: 36+
- Functions: 16+
- Policies: 15+
- Indexes: 50+

### 1.6 Restore into Disposable Database

**Method A: Restore to new Supabase project (recommended)**

1. Create a new temporary Supabase project
2. Run: `supabase backups restore --remote="CONNECTION_STRING"`
   - Or use dashboard → Database → Backups → Restore to new project
3. Restore roles first: `psql "CONNECTION_NEW" -f roles.sql`
4. Restore schema: `psql "CONNECTION_NEW" -f schema.sql`
5. Restore data: `psql "CONNECTION_NEW" -f data.sql`
6. Verify: `psql "CONNECTION_NEW" "SELECT count(*) FROM public.consent_records;"`
7. **Destroy** temporary project after verification.

**Method B: Restore to existing project (point-in-time)**

⚠️ **Warning:** This overwrites the target database. Only use with approval.

1. Enable PITR add-on in target project (if needed)
2. Go to Dashboard → Database → Backups
3. Select backup → Restore to current project
4. Or use CLI: `supabase backups restore --timestamp <epoch> --remote="CONNECTION_STRING"`
5. Verify all migrations still apply: `npx supabase migration reset --linked`

### 2. Consent Function Hardening

#### 2.1 Migration 017: Search Path Hardening

**File:** `supabase/migrations/20261223000017_consent_search_path_hardening.sql`

**Changes:**
- Adds `SET search_path = pg_catalog, public, pg_temp` to 3 SECURITY DEFINER functions
- Preserves all function signatures, return types, and business logic
- Adds EXECUTE grants to service_role, authenticated, and anon (re-applied after CREATE OR REPLACE)
- Rollback drops and re-applies original 009 definitions

**Security Impact:**
- Defense-in-depth against search-path manipulation attacks
- Functions now explicitly resolve in: pg_catalog → public → pg_temp
- No change to existing RPC behavior for callers
- Requires migration execution to take effect

**Prerequisites before execution:**
- Client approval
- Staging database backup completed (see Section 1)
- Verification that no other functions depend on current search_path behavior

#### 2.2 Verification after Migration

```sql
-- Confirm search_path is set
SELECT proname, prosecdef, proconfig
FROM pg_proc
WHERE pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
AND proname IN ('has_marketing_consent', 'has_transactional_consent', 'is_consent_withdrawn');

-- Confirm function still works
SELECT public.has_marketing_consent('00000000-0000-0000-0000-000000000001'::uuid, 'EMAIL');
SELECT public.has_transactional_consent('00000000-0000-0000-0000-000000000001'::uuid, 'WHATSAPP');
SELECT public.is_consent_withdrawn('00000000-0000-0000-0000-000000000001'::uuid, 'EMAIL', 'MARKETING');
```

### 3. Security Hardening Checklist

| Item | Status | Action |
|------|--------|--------|
| Backup created and verified | ❌ Not yet | Run `supabase db dump --linked` or direct `pg_dump` |
| Consent function hardening migration | ⏳ Proposed | Await client approval |
| Resend `RESEND_WEBHOOK_SECRET` configured | ❌ Not yet | Obtain from Resend dashboard |
| Meta WhatsApp credentials configured | ❌ Not yet | Complete Meta Business onboarding |
| Resend adapter fail-closed | ✅ Completed | Code fix delivered |
| Webhook signature verification | ✅ Completed | Both route and adapter updated |
| Duplicate event replay protection | ✅ Completed | webhook_events table with UNIQUE constraint |

### 4. WhatsApp Integration Status

- **Current experience:** `wa.me` click-to-chat with client's normal WhatsApp number
- **Cloud API sending:** Disabled (no Meta Business onboarding)
- **Required credentials (not yet configured):**
  - `META_WHATSAPP_ACCESS_TOKEN`
  - `META_GRAPH_API_VERSION` (e.g., "v21.0")
  - `META_WHATSAPP_PHONE_NUMBER_ID`
  - `META_APP_SECRET`
  - `META_WHATSAPP_VERIFY_TOKEN`
- **Status:** Retain `wa.me` experience; Cloud API ready but sending disabled until onboarding

### 5. Rollback Procedure

**If migration 017 causes issues:**

1. **Rollback migration:**
   ```bash
   npx supabase migration down --linked 20261223000017_consent_search_path_hardening.sql
   ```
   Or manually re-create original functions without `SET search_path`:
   ```sql
   CREATE OR REPLACE FUNCTION public.has_marketing_consent(...) ... $$ LANGUAGE plpgsql SECURITY DEFINER;
   ```

2. **Verify rollback:**
   ```sql
   SELECT proname, prosecdef, proconfig FROM pg_proc WHERE proname IN (...);
   ```

3. **Restore from backup if needed:**
   - Use backup from Section 1
   - `pg_restore -d "CONNECTION_STRING" backup.dump`
   - Or `psql "CONNECTION_STRING" -f backup.sql`

4. **Notify team** and reassess before re-applying.

### 6. Contacts and Credentials

| Item | Source | Stored |
|------|--------|--------|
| Database password | Supabase dashboard → Settings | ❌ Not in repo (env var only) |
| Resend API key | Resend dashboard | ❌ Not configured |
| Resend webhook secret | Resend dashboard → Webhooks | ❌ Not configured |
| Meta App secret | Meta developer portal | ❌ Not configured |
| Meta WhatsApp phone number ID | Meta WhatsApp Manager | ❌ Not configured |
| Graph API version | Meta settings | ❌ Not configured |
| WhatsApp verify token | Self-generated (during onboarding) | ❌ Not configured |

**Never commit credential values.** Use `.env.local` or secret management.

---
## End of Runbook