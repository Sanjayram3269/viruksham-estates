# Backend Verification Report

**Project:** Viruksham Estates\
**Date:** December 24, 2026\
**Scope:** Final Phase 0–5 closure sprint: local Supabase restore, migration reconciliation, backend fixes, automated and live workflow verification.\
**Constraint:** No production or hosted staging changes; no `supabase db reset`; no volume deletion; no secrets printed or committed.

---

## 1. Local Environment

- Docker server `29.10.1`; host memory 15.7 GB total, 3.71 GB free.
- Local Supabase stack running via `npx supabase start` workflow (no reset). PostgreSQL, Auth, REST, Storage, Realtime, Kong, Analytics and Mailpit healthy. `vector` log shipper restarts due to unreachable IPv6 Docker log socket; non-critical sidecar. Studio, imgproxy, pg_meta, edge_runtime and pooler are not started by the CLI in this configuration.
- Local backup before migration apply: `/tmp/viruksham-local-backup/pre_migration_up.dump`.
- Local test credentials used only from `supabase status -o env` and kept out of reports and commits. Test app ran with env overrides pointing at `http://127.0.0.1:54321`; `.env.local` was not edited.

---

## 2. Migration Reconciliation

| Item | Result |
|---|---|
| Local files | 26 migrations, `20261010000001`–`20261224000026` |
| Local applied before sprint | `001`–`007` only (verified from `supabase_migrations.schema_migrations`) |
| Local applied now | All 26 in order via `npx supabase migration up --local` |
| Migration `025` review | Safe and additive. Drops legacy `own_consent` policy; revokes anon/PUBLIC on Phase 4/5 tables; revokes UPDATE/DELETE on `consent_records` from authenticated; expands notification delivery statuses; restricts DB worker to `IN_APP`; creates admin-only `automation_rules`. Idempotent guards used where practical. Rollback note present in file |
| Migration `026` added | Fixes ambiguous `status` reference in `public.is_consent_withdrawn()` (SQLSTATE 42702) reported by `supabase db lint`; grants preserved; verified by executing the function |
| Schema check | 31 public tables, RLS enabled on all 31; policy count verified per table |
| DB lint | `npx supabase db lint --local --level warning` → **No schema errors found** |
| Staging history | **Unverified.** `npx supabase migration list --linked` fails with TLS error because the direct DB host has no DNS record. Prior records conflict (`001`–`024` applied vs `018`–`025` pending). Not resolved by assumption; requires pooler connection string. No remote migration applied |
| Divergence/duplicates | No duplicate versions locally; migration files are unique and sequential |

---

## 3. Backend Fixes in This Sprint

1. `app/api/webhooks/resend/route.ts`: legacy `X-Resend-Signature` comparison now uses `safeEqual` (timing-safe). The Svix path was already timing-safe.
2. `supabase/migrations/20261224000026_fix_consent_withdrawn_ambiguity.sql`: renames the PL/pgSQL variable and qualifies columns in `is_consent_withdrawn()`; re-applies the grants from migration 017 (no anon access).
3. `tests/phase4-blocker-resolution.test.mjs`: two source-pattern assertions about the Resend adapter were aligned to the timing-safe implementation and replaced with real behavior tests for valid and invalid signatures. Route source check now expects the timing-safe compare. No test disabled or weakened.
4. Earlier-sprint backend fixes in the working tree were re-verified against the live local stack (auth, consent, enquiry, worker, webhooks, automation). See section 5.

---

## 4. Workflow Verification (A–I)

All workflows were run against local Supabase and the local Next.js dev server on `127.0.0.1:3000` using local credentials. Each check recorded input, expected result and actual result.

| Flow | Input | Expected | Actual | Status |
|---|---|---|---|---|
| A. Customer registration → profile → login | `POST /api/auth/register` with unique email, password, name, phone | 201; profile+customer linked; sign-in works; `/api/customer/profile` returns own data | 201; `customers.profile_id = auth user id`; sign-in OK; profile API 200 | **PASS** |
| A. Duplicate phone | Same phone with new email | 409 | 409 | **PASS** |
| B. Admin login → role → protected access | Admin credentials; GET `/admin/dashboard`; `/api/admin/projects` CRUD | Admin page 200; admin API 200/201/200/200; non-admin 401; anonymous 401; non-admin admin page 307 | All matched (`admin-projects-api.test.mjs` 3/3 + dashboard 200) | **PASS** |
| C. Public enquiry → DB → consent | Valid enquiry JSON with `consent: true`, Origin header | 201; enquiry row; one `consent_records` row `TRANSACTIONAL`, channel `EMAIL`, `GRANTED`, source `enquiry_form` | Enquiry and consent rows created as expected | **PASS** |
| C. Enquiry without consent | `consent: false` | 422 | 422 | **PASS** |
| C. Rate limit | Repeated requests from same client bucket | 429 after limit | 429 observed | **PASS** |
| D. Consent creation + withdrawal | Authenticated customer inserts `MARKETING`/`EMAIL`/`GRANTED` consent; `POST /api/consent/withdraw` | Insert succeeds; direct UPDATE denied; withdrawal 200; status `WITHDRAWN`, `withdrawn_at` set; `activity_logs` row `CONSENT_WITHDRAWN`; repeat 409; unauthenticated 401 | All matched; direct UPDATE error `42501`; audit row present | **PASS** |
| E. Password reset | `resetPasswordForEmail`; read Mailpit message; `verifyOtp(type=recovery)`; `updateUser(password)`; sign in | Reset email delivered; token verifies; new password works; old password fails | Email received in Mailpit; recovery verified; new login OK; old password rejected | **PASS** |
| F. Notification creation → worker → delivery state | IN_APP job; marketing EMAIL job after consent withdrawal; transactional EMAIL job without provider key; worker called with/without bearer | Missing/wrong bearer 401; IN_APP delivered once; marketing job `SKIPPED` (consent); provider job `FAILED` fail-closed; no duplicates on rerun | All matched; worker health GET 200 | **PASS** |
| G. Webhooks | Resend: missing/invalid signature, valid legacy HMAC, replay, valid Svix; WhatsApp: verify challenge, wrong token, invalid signature, valid signed `read` status, replay | 401 for missing/invalid; 200 for valid; one `webhook_events` row per event; job delivery status updated; replay creates no duplicate | All matched; Resend job `DELIVERED`; WhatsApp job `READ` with 1 attempt row and 1 event row | **PASS** |
| H. Automation rule | Non-admin create; admin create, toggle, execute, rules list, history | Non-admin 401; rule created/toggled/executed; `automation_rules` counters and `last_executed_at` updated; `activity_logs` `AUTOMATION_EXECUTION`; history returned | All matched | **PASS** |
| I. Customer A/B isolation | Customer B JWT reading/updating A profile, customer, consent; B withdrawing A consent; B reading A consents | B sees only own rows; read of A returns 0 rows; update blocked; withdrawal 403 and status unchanged | All matched | **PASS** |
| I. Result | — | — | 28/28 workflow checks passed | **PASS** |

Live runtime RLS/security suite (`tests/schema-integration.test.mjs` Suite 10) also passed 15/15 against local Supabase: anon enquiry consent constraint, published/unpublished visibility, CRM confidentiality, non-admin denial, admin write, role self-elevation trigger, audit log immutability, duplicate phone, FK RESTRICT, composite FK mismatch, unit deletion nullification, profile field update rules, migration integrity.

### Security privilege checks (live DB)

- `register_customer`: `service_role` only.
- `process_notification_jobs`: `service_role` only.
- `withdraw_consent`: `authenticated`, `service_role`.
- `has_marketing_consent`, `is_consent_withdrawn`: `authenticated`, `service_role`; no anon.
- `anon` has no privileges on Phase 4/5 tables.
- `is_admin()` is executable by anon but only reads `profiles.role` for `auth.uid()` and returns false when no session; it is used inside RLS policies.

---

## 5. Automated Verification

| Check | Result |
|---|---|
| `npm run typecheck` | PASS (exit 0) |
| `npm run build` | PASS (exit 0) |
| `npm run` test files individually, 15 files | **216 PASS / 0 FAIL / 0 SKIP** |
| `operations-database.test.mjs` (PGlite, includes migration 026) | PASS |
| `supabase db lint --local --level warning` | PASS — no schema errors |
| Repo-wide ESLint (`--max-old-space-size=4096`) | Completed: 39 errors, 97 warnings, 220 files — all in pre-existing untouched files |
| ESLint changed files (`app/api/webhooks/resend/route.ts`, `tests/phase4-blocker-resolution.test.mjs`) | PASS — exit 0, no findings |

Per-file test counts: admin-auth 20, admin-login 22, admin-projects-api 3, content-validation 9, enquiry 2, integration-config 1, operations-database 1, operations-hardening 2, phase4-blocker-resolution 21, phase5-customer-portal 26, project-validation 1, schema-integration 94, schema-invariants 8, seo 1, supabase-env 5. **Total 216 / 0 / 0.**

No test was disabled, skipped or weakened. The 18 previously skipped cases (15 runtime DB, 3 admin API) now execute and pass against the local environment.

---

## 6. Frontend and Application Smoke Test

- Route status checks with the dev server on local Supabase: `/`, `/projects`, `/about`, `/journal`, `/contact`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/confirm`, `/consent`, `/admin/login`, `/dashboard`, `/profile`, `/enquiries`, `/site-visits` returned 200. Protected admin routes (`/admin`, `/admin/enquiries`, `/admin/customers`, `/admin/site-visits`, `/admin/sales`, `/admin/media`, `/admin/journal`, `/admin/notifications`) returned 307 to `/admin/login` without a session.
- Browser checks at 390×844 mobile viewport:
  - Home: full content rendered, main navigation present, no horizontal overflow (`scrollWidth - clientWidth = 0`).
  - Contact: heading, form (1 form, 9 fields), no overflow.
  - Register: form (4 inputs), no overflow.
  - Admin login: form present at mobile width. Submitting the form with the local admin account signed in and redirected to `/admin/dashboard`.
  - Admin dashboard: rendered with admin shell and welcome content, no horizontal overflow.
  - Admin enquiries (CRM): "Enquiry workspace" rendered, no horizontal overflow; `/api/admin/enquiries` returned 200 with records in the same session.
- Note 1: `/admin/automation` and `/admin/communication` are API routes (`/api/admin/automation`, `/api/admin/communication`), not pages; a browser request to the page paths returns 404. There is no admin index page at `/admin` (the dashboard is `/admin/dashboard`).
- Note 2: the preview tab was backgrounded, so browser animation/timer callbacks were paused; streamed Suspense content is shown when the frame is painted. This is a preview-tab limitation, not an app failure.
- Not viewed/tested: desktop visual QA, customer portal click-through in a browser, actual email template rendering, mobile landscape, and real provider delivery.

---

## 7. Residual Risks and Follow-ups

1. **Staging state unknown:** migrations and schema on staging must be verified with a pooler connection and a fresh backup before any push.
2. **Provider delivery untested:** Resend and Meta WhatsApp credentials, sender verification, WhatsApp template approval and webhook registration are required for real delivery tests.
3. **Lint debt:** 39 errors and 97 warnings remain in pre-existing files (explicit `any`, React hook set-state patterns, two untracked helper scripts with parse errors).
4. **Local test fixtures:** verification created local fixtures (`local-*@viruksham.test`, test enquiries, consents, notification jobs, webhook events, one automation rule). Clear them before a clean local demo if desired.
5. **Log shipper sidecar:** `vector` restarts on IPv6 log source error; harmless for app behavior, may be fixed by host IPv6/network configuration.

---

## 8. Conclusion

Local Supabase is restored and healthy; migrations `001`–`026` are applied and lint-clean locally; live RLS, privilege and workflow checks pass; all 216 tests pass with 0 skips; typecheck and production build pass; changed-file lint is clean. Hosted staging remains unverified and untouched, and real provider delivery is untested pending credentials. Phase 0–5 are closed for the local environment; hosted release needs the staging gate and provider credentials.
