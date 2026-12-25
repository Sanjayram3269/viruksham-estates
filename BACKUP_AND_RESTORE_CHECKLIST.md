# Staging Backup and Restoration Checklist

## Prerequisites

- [ ] Obtain staging database connection string (postgres://user:password@host:port/db)
- [ ] Obtain database password (not just service_role key)
- [ ] Ensure Docker is available (for pg_dump container)
- [ ] Confirm staging database is NOT production
- [ ] Verify sufficient disk space for backup (estimate: 100MB+)
- [ ] Ensure backup storage location is secure (NOT in git)

## Step 1: Create Genuine Restorable Backup

### Option A: Using Supabase CLI (requires database password)

```bash
# Connect to staging
supabase link --project-ref <staging-project-ref>

# Create backup
supabase db dump --linked --file backup_staging_$(date +%Y%m%d_%H%M%S).sql

# Verify backup file
ls -lh backup_staging_*.sql
head -50 backup_staging_*.sql  # Should contain CREATE TABLE, INSERT statements
```

### Option B: Using pg_dump directly (requires database password)

```bash
# Set password
export PGPASSWORD='your_database_password'

# Create backup
pg_dump -h <host> -p <port> -U postgres -d postgres \
  --no-owner --no-acl --clean \
  -f backup_staging_$(date +%Y%m%d_%H%M%S).sql

# Verify backup
wc -l backup_staging_*.sql  # Should be thousands of lines
grep -c "CREATE TABLE" backup_staging_*.sql  # Should be > 0
grep -c "INSERT INTO" backup_staging_*.sql  # Should be > 0
```

### Option C: Using Docker (if available)

```bash
docker run --rm \
  -e PGPASSWORD='your_database_password' \
  -v $(pwd):/backup \
  postgres:15 \
  pg_dump -h <host> -p <port> -U postgres -d postgres \
  --no-owner --no-acl --clean \
  -f /backup/backup_staging_$(date +%Y%m%d_%H%M%S).sql
```

## Step 2: Verify Backup Integrity

- [ ] File size > 100KB (should be at least 100KB for a real database)
- [ ] File contains `CREATE TABLE public.profiles` (or similar)
- [ ] File contains `INSERT INTO public.profiles` (or similar)
- [ ] File contains `CREATE TABLE public.customers`
- [ ] File contains `CREATE TABLE public.enquiries`
- [ ] File contains `CREATE TABLE public.site_visits`
- [ ] File contains `CREATE TABLE public.consent_records`
- [ ] File contains `CREATE TABLE public.notification_jobs`
- [ ] File ends with `\.` (pg_dump terminator)
- [ ] File has no obvious corruption (truncated lines, missing semicolons)

### Integrity Check Commands

```bash
# Check file size
ls -lh backup_staging_*.sql

# Check for required tables
grep -c "CREATE TABLE public" backup_staging_*.sql

# Check for data
grep -c "INSERT INTO public" backup_staging_*.sql

# Check for terminator
tail -5 backup_staging_*.sql | grep "\\\."

# Verify no truncation
tail -1 backup_staging_*.sql | wc -c  # Should be > 0
```

## Step 3: Test Restore on Disposable Database

### Option A: Restore to Local Supabase

```bash
# Start local Supabase
supabase start

# Restore backup
supabase db reset --local
psql -h localhost -p 54322 -U postgres -d postgres -f backup_staging_*.sql

# Verify data
psql -h localhost -p 54322 -U postgres -d postgres -c "SELECT count(*) FROM public.profiles;"
psql -h localhost -p 54322 -U postgres -d postgres -c "SELECT count(*) FROM public.customers;"
```

### Option B: Restore to Disposable Supabase Project

```bash
# Create new project (or use existing disposable)
# Get connection string

# Restore
psql "$DISPOSABLE_DB_URL" -f backup_staging_*.sql

# Verify
psql "$DISPOSABLE_DB_URL" -c "SELECT count(*) FROM public.profiles;"
```

## Step 4: Document Backup

- [ ] Record backup timestamp
- [ ] Record backup file hash (sha256sum)
- [ ] Record backup file size
- [ ] Record database version
- [ ] Store backup in secure location
- [ ] Document restore procedure
- [ ] Test restore procedure at least once

## Step 5: Pre-Migration Backup (Before Applying 018-022)

- [ ] Create backup immediately before migration application
- [ ] Verify backup integrity (Step 2)
- [ ] Store backup with timestamp including "pre_phase5"
- [ ] Confirm backup can be restored (Step 3)

## Step 6: Post-Migration Backup (After Applying 018-022)

- [ ] Create backup immediately after migration application
- [ ] Verify backup integrity
- [ ] Store backup with timestamp including "post_phase5"
- [ ] This backup serves as rollback point if needed

## Recovery Procedure

### Full Restore (from pre-migration backup)

```bash
# 1. Stop application (if running)
# 2. Restore database
psql "$STAGING_DB_URL" -f backup_staging_pre_phase5.sql

# 3. Verify data
psql "$STAGING_DB_URL" -c "SELECT count(*) FROM public.profiles;"
psql "$STAGING_DB_URL" -c "SELECT count(*) FROM public.customers;"
psql "$STAGING_DB_URL" -c "SELECT count(*) FROM public.enquiries;"

# 4. Verify RLS policies reverted
psql "$STAGING_DB_URL" -c "SELECT * FROM pg_policies WHERE tablename IN ('profiles', 'customers', 'enquiries', 'site_visits', 'consent_records', 'notification_jobs');"

# 5. Restart application
```

### Partial Restore (specific tables only)

```bash
# Restore only specific tables if needed
pg_restore -h <host> -p <port> -U postgres -d postgres \
  -t public.profiles -t public.customers \
  backup_staging_pre_phase5.sql
```

## Critical Notes

1. **The existing `backup_phase4_staging.sql` (3,086 bytes) is NOT a restorable backup.**
   - It contains only inspection queries, not CREATE TABLE or INSERT statements.
   - Do not use it for recovery.

2. **A genuine backup must contain:**
   - CREATE TABLE statements for all public schema tables
   - INSERT statements with actual data
   - CREATE INDEX statements
   - CREATE POLICY statements
   - CREATE FUNCTION statements
   - CREATE TRIGGER statements

3. **Backup verification is mandatory** before any migration application.

4. **Store backups securely** — never commit to git, never store in public locations.

5. **Test restore procedure** at least once on a disposable database before relying on it for disaster recovery.