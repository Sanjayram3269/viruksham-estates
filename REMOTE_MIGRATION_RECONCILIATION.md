# REMOTE MIGRATION RECONCILIATION — VIRUKSHAM ESTATES

**Date:** December 24, 2026\
**Project:** Viruksham Estates (staging: viruksham-estates-staging)\
**Status:** Reconciliation based on local files + historical records (remote connection pending)

---

## 1. Migration State Summary

### Remote database state (from historical records)

| Migration | Status | Notes |
|-----------|--------|-------|
| 001-016 | ✅ **Applied** | All 16 migrations confirmed applied remotely (per user/historical records) |
| 017 | ❌ **Pending** | Not applied remotely |
| 018 | ❌ **Pending** | Not applied remotely |
| 019 | ❌ **Pending** | Not applied remotely |
| 020 | ❌ **Pending** | Not applied remotely |
| 021 | ❌ **Pending** | Not applied remotely |
| 022 | ❌ **Pending** | Not applied remotely |
| 023 | ❌ **Pending** | Not applied remotely |
| 024 | ❌ **Pending** | Not applied remotely |

**Summary:** Migrations 001-016 applied (16/24). Migrations 017-024 pending (8/24).

### Local migration inventory

All 24 migration files exist locally in `supabase/migrations/`:
- 001-016: Pre-existing (pre-Phase 5)
- 017-024: New Phase 5 migrations

---

## 2. Remote Migration History Status

### Cannot Verify Remotely

The Supabase CLI cannot connect to the remote staging database because:
- **Direct hostname** `db.tgwqzfadgtuwrrfexeyo.supabase.co` has no DNS A record (returns 127.0.0.1)
- **CLI error:** `tls error (The server does not support SSL connections)`

**Workaround:** Use `--db-url` with session pooler connection string. But this has not been provided yet.

### What We Know from Local Files

| Migration | Local Content | Remote State (known) |
|-----------|--------------|---------------------|
| 001-016 | Files exist | ✅ Applied |
| 009 | Consent management, consent_records table, consent functions | ✅ Applied |
| 017 | Search_path hardening on 3 consent functions | ❌ Not applied |
| 018 | Profile_id model, customer RLS policies | ❌ Not applied |
| 019 | Enquiry customer linkage | ❌ Not applied |
| 020 | Site visit customer RLS | ❌ Not applied |
| 021 | No-op (empty migration) | ❌ Not applied |
| 022 | Consent customer RLS policies | ❌ Not applied |
| 023 | register_customer() function | ❌ Not applied |
| 024 | withdraw_consent() function | ❌ Not applied |

---

## 3. Comparison: Local vs Remote

### Local has 24 files. Remote has 16 applied + 8 pending.

### The 8 pending migrations (017-024) all have:

| Criterion | Local Status | Remote Status |
|-----------|-------------|---------------|
| Migration file exists | ✅ Yes (all 8) | ✅ Unknown (assumed yes) |
| Migration applied | ❌ No | ❓ Unknown (cannot verify) |
| Migration dependencies met | ✅ Depends on 001-016 which are applied | ✅ 001-016 applied → dependencies met |
| Function definitions exist | ✅ 023 and 024 have CREATE OR REPLACE FUNCTION | ❓ Unknown |
| RLS policies exist | ✅ 018, 019, 020, 022 have CREATE POLICY | ❓ Unknown |
| SQL syntax compatible | ✅ Reviewed and valid | ❓ Unknown |

### Key concern: Migration 021

- **Local:** Empty migration (only comments)
- **Remote:** Unknown if anything was added
- **Action needed:** Verify if remote has content in 021

---

## 4. Migration Version Comparison Table

| # | Migration Name | Local File | Remote Applied? | Dependencies | Critical Issues |
|---|---------------|-----------|----------------|-------------|----------------|
| 017 | Consent Search Path Hardening | ✅ File exists | ❌ Not applied | 009 (consent_records) | ✅ Safe to apply |
| 018 | Customer Portal RLS | ✅ File exists | ❌ Not applied | 002, 005, 007 | ⚠️ Requires fixes (idempotency, column restrictions) |
| 019 | Enquiry Customer Linkage | ✅ File exists | ❌ Not applied | 004, 005, 018 | ⚠️ Requires fixes (idempotency) |
| 020 | Site Visit Customer RLS | ✅ File exists | ❌ Not applied | 005, 007, 018 | ❌ Missing stored functions |
| 021 | Project Customer Access | ✅ Empty file | ❓ Unknown | 003, 005, 007 | ⚠️ Empty, needs decision |
| 022 | Consent Customer RLS | ✅ File exists | ❌ Not applied | 009, 015 | ⚠️ Requires fixes (validations, idempotency) |
| 023 | Registration Transactional | ✅ File exists (function) | ❌ Not applied | 002, 005, 018 | 🔴 CRITICAL: ownership transfer issue |
| 024 | Withdrawal Function | ✅ File exists (function) | ❌ Not applied | 002, 018, 022 | 🔴 CRITICAL: TOCTOU race condition |

---

## 5. Missing/Migrated/Missing Analysis

### ✅ Present locally, ✅ Applied remotely (001-016)

All 16 earlier migrations are confirmed applied. No action needed.

### ❌ Present locally, ❌ NOT applied remotely (017-024)

All 8 new Phase 5 migrations are present locally but not applied. These need to be applied in order.

### ❓ Unknown remote state

- Exact remote schema state (some columns, policies, functions may partially exist)
- Whether any remote application attempts were made and failed
- Current remote RLS policy configuration

---

## 6. Reconciliation Required Actions

### Before applying any migrations:

1. **Provide connection string** — needed to verify remote state
2. **Fix CRITICAL issues** in 023 and 024 (ownership transfer + TOCTOU race)
3. **Fix HIGH issues** in 018-022 (idempotency, search_path, validations)
4. **Decide on 021** — remove or implement
5. **Install Docker Desktop** — if using shadow database operations

### After fixes and connection:

1. Apply migrations 017-024 in numeric order
2. Verify all functions and policies exist
3. Run security checks (section 6.7-6.10 from the safety audit)
4. Execute application tests to verify functionality

### Rollback plan:

If any migration fails during application:
```bash
supabase migration redo --db-url "$SUPABASE_DB_URL" <version>
```
Or manually run down-version using `supabase migration down`.

---

## 7. Summary Table

| Criterion | Value |
|-----------|-------|
| Total local migrations | 24 |
| Already applied remotely | 16 (001-016) |
| Pending application | 8 (017-024) |
| Remote connectivity | ❌ Not established (no connection string) |
| Remote migration state | ✅ 16 applied, 8 pending (known from history) |
| CRITICAL fixes needed | 2 (023 ownership, 024 race) |
| HIGH fixes needed | 3+ (018 idempotency, 018-022 search_path, 022 validations) |
| Low fixes needed | 5+ (various minor issues) |
| Can verify remotely | ❌ No (connection pending) |
| Can apply remotely | ❌ No (pending fixes + connection) |

---

## 8. Next Steps (Waiting for User)

1. Provide session pooler connection string from Supabase Dashboard
2. Confirm fixes will be applied to migration files before staging deployment
3. Confirm execution order: 017 → 018 → 019 → 020 → 021 → 022 → 023 → 024
4. Confirm no destructive operations (read-only audit confirmed)

**No migrations applied. No database records modified. No production data touched.**