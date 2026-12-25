# Phase 0–5 Closure Matrix

**Project:** Viruksham Estates\
**Date:** December 24, 2026\
**Purpose:** Final closure status for every phase and critical feature, based on local live verification.\
**Classification:** PASS — implemented and verified; PARTIAL — implemented, verification incomplete; FAIL — defective; BLOCKED — external dependency or environment issue; NOT STARTED — not implemented.

Phase naming follows `MASTER_PROJECT_ROADMAP.md`: Phase 0 foundation, Phase 1 database architecture, Phase 2 auth/admin, Phase 3 public website, Phase 4 staging/backend integration and operations, Phase 5 customer portal.

---

## 1. Closure Summary

| Phase | Scope | Verification done | Status | Notes |
|---|---|---|---|---|
| Phase 0 | Foundation: Next.js 16 App Router, TypeScript, Tailwind, Supabase clients, layout, design tokens, SEO | Typecheck PASS, production build PASS, SEO tests PASS, browser render at mobile width without horizontal overflow | **PASS** | Desktop visual review not performed; classified PARTIAL for visual QA only if strict design review is required |
| Phase 1 | Database architecture: 26 migrations, schema, RLS, functions, indexes, audit | Local apply of all 26 migrations; DB lint clean; live RLS/privilege/function checks; PGlite tests | **PASS (local)** | Staging migration state **BLOCKED** (no DNS/pooler connection, no approval) |
| Phase 2 | Auth and admin: admin login, protected routes, roles, session, password reset | Unit tests, live admin API tests, live browser admin login → dashboard, non-admin denial, role checks, recovery email + password update | **PASS (local)** | Staging auth not verified |
| Phase 3 | Public website: home, projects, about, journal, contact/enquiry | HTTP route checks, unit tests, browser mobile render of home/contact/register, live enquiry + consent + rate limit | **PASS (local)** | Project detail/dynamic pages and desktop visuals not browser-checked; client content assets remain a business dependency |
| Phase 4 | Backend integration and operations: CRM, consent, notifications, webhooks, automation, communication | Typecheck/build, 216 tests, live workflows C/D/F/G/H, live grants/RLS, DB lint | **PASS (local)** | Real Resend/WhatsApp delivery **BLOCKED** (no credentials); staging **BLOCKED** |
| Phase 5 | Customer portal: registration, profile, consent withdrawal, customer RLS, isolation | Live registration/login/profile, consent withdrawal + audit, two-customer isolation, 26 phase tests, live runtime RLS suite | **PASS (local)** | Browser click-through of all portal pages and staging apply **PARTIAL/BLOCKED** |

**Overall:** Phases 0–5 are **closed for the local environment**. Hosted staging/production is **not closed**: staging migrations are unapplied/unverified and real provider delivery is untested.

---

## 2. Detailed Matrix

### Phase 0 — Foundation

| Feature | Evidence | Verification | Status |
|---|---|---|---|
| App Router, TypeScript, Tailwind, components | `app/`, `components/`, `lib/` | `npm run typecheck` PASS; `npm run build` PASS | PASS |
| Supabase client separation (server/browser/public/admin) | `lib/supabase/*` | Build/typecheck; env tests 5/5; service key used only server-side | PASS |
| SEO, metadata, sitemap, robots | `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts` | `seo.test.mjs` PASS | PASS |
| Design system and responsive layout | `lib/design-tokens.ts`, global styles | Mobile browser checks: home/contact/register/admin pages no horizontal overflow | PARTIAL — desktop and visual QA not done |

### Phase 1 — Database architecture

| Feature | Evidence | Verification | Status |
|---|---|---|---|
| Ordered migrations `001`–`026` | `supabase/migrations/` | 26 files; 26 rows in local `schema_migrations`; applied in order without reset | PASS (local) |
| RLS enabled on all tables | Local DB inspection | 31/31 public tables have RLS enabled; policy counts verified | PASS (local) |
| Customer ownership model (`profile_id`) | Migrations `018`, `022`, `023`, `024` | Live two-customer isolation test; `register_customer` ownership check | PASS (local) |
| Consent functions (`has_marketing_consent`, `has_transactional_consent`, `is_consent_withdrawn`) | Migrations `009`, `017`, `026` | Live execution; `is_consent_withdrawn` fixed and lint clean | PASS (local) |
| Registration and withdrawal functions | Migrations `023`, `024` | Live RPC calls and error states (409/403/401) verified | PASS (local) |
| Notification worker DB function and status constraint | Migrations `015`, `025` | Live IN_APP processing; statuses `DELIVERED`/`READ` accepted | PASS (local) |
| Audit log immutability | Migration `007`, live runtime suite | Admin UPDATE/DELETE on `activity_logs` denied | PASS (local) |
| Schema lint | `supabase db lint --local` | No schema errors found | PASS (local) |
| Staging migration state | Remote project `tgwqzfadgtuwrrfexeyo` | CLI connection fails (direct DB host has no DNS); records conflict | BLOCKED |

### Phase 2 — Authentication and admin

| Feature | Evidence | Verification | Status |
|---|---|---|---|
| Admin login and protected shell | `/admin/login`, `app/admin/(protected)/layout.tsx` | Unit tests 42; live browser login redirected to `/admin/dashboard`; anonymous routes 307 to login | PASS (local) |
| Role authorization | `lib/auth/admin.ts`, `is_admin()`, admin API route guards | Live admin API 3/3; non-admin 401 on admin API and 307 on admin shell; role self-elevation trigger blocks | PASS (local) |
| Session handling and cookies | `lib/supabase/server.ts`, `proxy.ts` | Live cookie session used across app requests; sign-out not browser-tested | PARTIAL |
| Customer registration | `/api/auth/register`, `register_customer()` | Live 201 with profile+customer; duplicate phone 409 | PASS (local) |
| Customer profile API | `/api/customer/profile` | Live 200 with own profile/customer | PASS (local) |
| Password reset / confirmation | `/forgot-password`, `/reset-password`, `/confirm` | Reset email delivered (Mailpit); recovery token verified; password updated; new login works; old password fails | PASS (backend/local); browser page click-through PARTIAL |
| Admin management screens | Projects, enquiries, customers, site visits, sales, media, journal, content, notifications, analytics | Build PASS; browser mobile check of dashboard + CRM shell; projects CRUD API live | PARTIAL — full click-through of every admin screen not done |

### Phase 3 — Public website

| Feature | Evidence | Verification | Status |
|---|---|---|---|
| Home | `app/(site)/page.tsx` | HTTP 200; browser mobile render; navigation present | PASS (local) |
| Projects list and detail | `/projects`, `/projects/[slug]`, public data layer | HTTP 200; project validation tests; published/unpublished visibility verified live | PARTIAL — project detail page not opened in browser |
| About / founder journey | `/about`, `app/(site)/founder-journey` | HTTP 200, build PASS | PARTIAL — not browser-checked in this sprint |
| Journal | `/journal` | HTTP 200, build PASS | PARTIAL — not browser-checked; no published posts seeded |
| Contact and enquiry form | `/contact`, `/api/enquiries` | Browser mobile render (form present); live POST 201 with consent row; no-consent 422; rate limit 429 | PASS (local) |
| Client content/assets | `CLIENT_ASSET_CHECKLIST.md` | Not part of code verification | BLOCKED (client input) |

### Phase 4 — Backend integration and operations

| Feature | Evidence | Verification | Status |
|---|---|---|---|
| CRM/enquiry API and operational workspace | `/api/admin/enquiries`, `components/admin/operations-workspace.tsx`, `/api/admin/customers`, followups, sales, site visits | Build PASS; live admin enquiries API 200; browser mobile render of CRM shell; create/validate/delete project lifecycle live | PASS (local API); full browser CRM workflow PARTIAL |
| Consent management | `consent_records`, `lib/consent/service.ts`, `/api/consent/withdraw`, `/api/admin/consent` | Live create → withdraw → audit; direct UPDATE denied; repeat 409; unauth 401; cross-customer 403 | PASS (local) |
| Notification worker | `/api/notifications/worker`, `lib/notifications/worker.ts` | Bearer auth 401/200; IN_APP delivered once; no duplicate; marketing skip; fail-closed provider failure | PASS (local) |
| Resend integration | `lib/notifications/providers/resend-email.ts` | Fail-closed without key; signature behavior tests pass | PARTIAL — real send blocked (credentials) |
| WhatsApp integration | `lib/notifications/providers/whatsapp-cloud.ts` | Fail-closed without credentials; status mapping verified live via webhook | PARTIAL — real send blocked (credentials) |
| Resend webhook | `/api/webhooks/resend` | Missing/invalid signature 401; legacy HMAC and Svix accepted; replay deduplicated; job status updated | PASS (local) |
| WhatsApp webhook | `/api/webhooks/whatsapp` | Verify challenge 200/403; invalid signature 401; signed `read` status maps to `READ`; replay deduplicated | PASS (local) |
| Automation rules and execution | `/api/admin/automation`, `lib/automation/*`, migration `025` | Admin create/toggle/execute/audit/history live; non-admin 401; `automation_runs` recorded | PASS (local) |
| Automation modules (reminders, alerts, assignment, follow-ups, communication) | `lib/automation/*`, `/api/admin/communication` | Build PASS; code and schema alignment tests pass | PARTIAL — not all modules exercised live |
| Live email/WhatsApp provider delivery | — | No credentials or templates configured | BLOCKED |
| Hosted staging verification | — | Staging migrations unverified; no staging run | BLOCKED |

### Phase 5 — Customer portal

| Feature | Evidence | Verification | Status |
|---|---|---|---|
| Registration → profile → login | `/register`, `/api/auth/register`, `/api/customer/profile` | Live 201 → sign-in → profile 200; duplicate phone 409 | PASS (local) |
| Profile management | `/profile`, `/api/customer/profile` | Live GET 200; profile field RLS checked in runtime suite | PASS (local API); page browser check PARTIAL |
| Customer dashboard | `/dashboard` | HTTP 200; build PASS | PARTIAL — not browser-checked in this sprint |
| Customer enquiries and site visits | `/enquiries`, `/enquiries/[id]`, `/site-visits`, migrations `019`/`020` | HTTP 200; schema/function tests pass; runtime RLS suite pass | PARTIAL — browser click-through not done |
| Consent UI and withdrawal | `/consent`, `components/consent/consent-withdrawal.tsx`, `/api/consent/withdraw`, migration `024` | Live withdrawal 200, status+timestamp+audit; 409/401/403 cases | PASS (local API); page browser check PARTIAL |
| Customer data isolation | Migrations `018`–`025` | Live two-customer test: profiles/customers/consents isolated; cross-update blocked; cross-withdraw 403 | PASS (local) |
| RLS and security tests | `tests/schema-integration.test.mjs` Suite 10 | 15/15 runtime DB cases pass live | PASS (local) |
| Migrations on staging | Remote project | Not applied/verified; no approval | BLOCKED |

---

## 3. Test and Check Summary

- Tests: **216 passed, 0 failed, 0 skipped** (15 files, sequential execution, live local environment).
- Workflow checks A–I: **28/28 passed**.
- Typecheck: PASS. Production build: PASS.
- DB lint: PASS. Changed-file ESLint: PASS. Repo-wide ESLint: 39 errors / 97 warnings, all pre-existing in untouched files.
- Local Supabase: healthy. Local migrations: 26/26 applied.
- Staging: not touched, not verified. Provider delivery: not tested.

---

## 4. Remaining Dependencies Before Hosted Release

1. **Staging migration reconciliation and apply** — pooler connection string, fresh restorable backup, explicit approval. Migrations `017`–`026` are locally verified; staging applied set must be confirmed from actual migration history.
2. **Provider credentials** — Resend (API key, verified sender, webhook secret) and Meta WhatsApp (token, phone number ID, app secret, verify token, approved templates, business account).
3. **Desktop visual QA and full browser click-through** — customer portal pages, admin screens, password reset/confirm pages, mobile landscape.
4. **Staging DNS/connection fix** or confirmed pooler URL.
5. **Lint debt cleanup** — 39 pre-existing errors and 97 warnings (explicit `any`, React hook set-state patterns, two untracked helper scripts with parse errors).
6. **Client content/legal inputs** — approved media, testimonials, consent wording, retention rules.

---

## 5. Evidence Map

| Evidence | Location |
|---|---|
| Sprint status and blockers | `ACCELERATED_DELIVERY_STATUS.md` |
| Fixes, workflow inputs/outcomes and checks | `BACKEND_VERIFICATION_REPORT.md` |
| Migrations `025`, `026` | `supabase/migrations/20261224000025_backend_hardening.sql`, `supabase/migrations/20261224000026_fix_consent_withdrawn_ambiguity.sql` |
| Workflow script results | Temporary local script (removed after run); results summarized in `BACKEND_VERIFICATION_REPORT.md` section 4 |
| Phase 6 architecture and plan | `PHASE_6_ARCHITECTURE.md`, `PHASE_6_IMPLEMENTATION_PLAN.md` |
