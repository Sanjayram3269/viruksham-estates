# Phase 6 Implementation Plan — AI, Automation and Business Intelligence

**Project:** Viruksham Estates\
**Date:** December 24, 2026\
**Status:** Plan only — entry gate not met; no Phase 6 code, migration or provider setup has started.\
**Companion document:** `PHASE_6_ARCHITECTURE.md`

---

## 1. Entry Gate (Must Pass Before Any Phase 6 Code)

| Gate item | Current status | Required evidence |
|---|---|---|
| Local Supabase stack healthy (no data loss) | **BLOCKED** — Docker Desktop WSL disk `ERROR_SHARING_VIOLATION` | `supabase start` succeeds; DB/storage/auth healthy; volumes preserved. |
| Migration state verified on target test env | **NOT DONE** — `018`–`025` not applied to staging; `025` local PGlite only | Applied migration list confirmed; migration `025` applied after backup. |
| Backup verified before remote change | **NOT DONE** | Fresh restorable backup confirmed for staging. |
| Baseline automated checks green | **PARTIAL** — typecheck/build/targeted lint/PGlite pass; repo-wide lint/combined runner OOM | Static checks pass; per-file tests pass; lint workaround or host memory fixed. |
| Live smoke for Phases 0–5 | **NOT TESTED** | Public enquiry, admin login/CRUD, customer registration/consent withdrawal, notifications/webhook test pass. |
| Provider credentials and sandbox verification | **NOT DONE** | Resend/Meta test sends and signed webhook tests pass; secrets in env only. |
| Privacy/consent basis for AI/BI agreed | **NOT DONE** | Client approves data fields, retention, processor use and consent copy. |

**Decision:** Because the gate is not met, Phase 6 implementation is **not begun**. `P6-01` below is prepared and ready to start once the gate items are checked off.

---

## 2. Workstreams

### Wave 1 — Business Intelligence Foundation (no AI provider required)

| Task ID | Task | Deliverables | Acceptance criteria |
|---|---|---|---|
| **P6-01** | **Analytics read model and KPI service design spike** (first task) | `lib/intelligence/kpis.ts`, SQL/RPC query prototypes, metric definition document, tests for KPI calculations against PGlite | Metrics use existing verified fields; no mocked data; queries are admin/RLS safe; PGlite tests pass; definitions reviewed with owner. |
| P6-02 | Migration `026` — analytics snapshots and read helpers | `analytics_daily_snapshots` table, RLS, admin-only RPCs, grants, rollback notes | Migration passes PGlite schema/operations tests; `anon` denied; admin allowed; idempotent snapshot upsert. |
| P6-03 | Admin analytics API + dashboard | `/api/admin/analytics/overview`, dashboard UI, date/project/source filters, freshness indicator, CSV export | Auth guard denies non-admin; filters work; exports audited; empty states; browser smoke at desktop/mobile. |
| P6-04 | Daily snapshot worker | Worker/scheduler job computing aggregates in business timezone | Idempotent by date; bounded batch; failure logged; no PII in snapshots. |

### Wave 2 — Deterministic Lead Scoring and Automation Audit

| Task ID | Task | Deliverables | Acceptance criteria |
|---|---|---|---|
| P6-05 | Lead scoring migration | `lead_scores` table, RLS, recompute RPC/function | Score 0–100 with factor breakdown; versioned; admin-only read; service/server write; tests. |
| P6-06 | Deterministic scoring service + admin UI | Scoring engine, enquiry list/detail score display with factors | Same inputs produce same score; weights documented; no AI dependency; non-admin denied. |
| P6-07 | Automation rule run audit + guardrails | `automation_rule_runs`, rule execution wrapper, daily caps, approval flag | Each run idempotent and audited; failures retried per rule; kill switch works; tests. |

### Wave 3 — AI Gateway and Human-in-the-Loop Suggestions

| Task ID | Task | Deliverables | Acceptance criteria |
|---|---|---|---|
| P6-08 | AI gateway foundation | `lib/intelligence/ai-gateway.ts`, provider adapter, env config, timeout/retry, rate/cost caps, feature flag | Missing key disables AI cleanly; invalid JSON rejected; no secrets/log PII; unit tests with mocked provider. |
| P6-09 | Migration `027` — AI runs and suggestions | `ai_runs`, `ai_suggestions`, RLS, review RPCs | Admin-only; service inserts; review transitions validated; rollback notes; PGlite tests. |
| P6-10 | Enquiry summary and classification suggestions | API/UI for suggestions, prompt registry with versions, Zod schemas | Suggestion stored as `NEW`; admin can accept/edit/dismiss; reviewer/time recorded; never auto-changes enquiry status. |
| P6-11 | AI evaluation and feedback | Feedback capture, acceptance/dismissal stats, cost/completion stats | Feedback stored; dashboards show adoption; no PII leakage. |

### Wave 4 — Drafting and Advanced Automation

| Task ID | Task | Deliverables | Acceptance criteria |
|---|---|---|---|
| P6-12 | Reply drafting with approval workflow | Draft suggestion UI; admin approval queues existing notification job | Only explicit admin approval queues/sends; consent/purpose checks enforced; template/signature checks; audit log. |
| P6-13 | Follow-up recommendation service | Recommendation suggestions with due dates/priority; accept → task | Recommendations explainable; no auto-creation without admin or rule approval; tests. |
| P6-14 | Automation rule extension | `rule_type`, `conditions`, `actions`, `max_runs_per_day` columns + evaluator | Validated JSON config; dry-run mode; no recursive trigger loops; admin audit on config change. |

### Wave 5 — Hardening and Release Readiness

| Task ID | Task | Deliverables | Acceptance criteria |
|---|---|---|---|
| P6-15 | Security and privacy test pack | RLS/JWT negative tests, consent withdrawal tests, prompt-injection/oversized input tests | Non-admin and cross-customer access denied; withdrawn consent excluded from marketing; tests pass live on isolated env. |
| P6-16 | Performance, cost and reliability | Load checks for dashboards/snapshots; provider timeout/circuit breaker tests; runbook | Dashboard response target met; AI outage degrades gracefully; cost caps enforced; runbook written. |
| P6-17 | Staging/browser verification and docs | Staging test run, browser smoke, KPI definition sign-off, release notes | All checks pass with evidence; remaining risks listed; no production changes without approval. |

---

## 3. First Task Definition — `P6-01`

**Title:** Analytics read model and KPI service design spike\
**Type:** Read-only design + testable query layer; no AI provider, no customer-facing change.\
**Preconditions:** entry gate items above are satisfied (especially Docker/Supabase health and migration `025` verified on the test environment).\
**Scope:**
1. Inspect final applied schema for `enquiries`, `customers`, `site_visits`, `sales`, `followups`, `activity_logs`, `consent_records`, `notification_jobs`, `enquiry_tasks`.
2. Define initial KPI catalogue with exact SQL definitions and date/timezone handling (`Asia/Kolkata`): new enquiries, response time, conversion rate, site visits, follow-up SLA compliance, pipeline value (only if source fields exist).
3. Implement `lib/intelligence/kpis.ts` with typed metric definitions and parameterised aggregate query builders/functions restricted to admin context.
4. Add PGlite test fixtures covering empty data, date boundaries, project/source filters and timezone boundaries.
5. Document which metrics are deferred because source data is absent; do not fabricate values.
6. List any required indexes or RPCs to be added in P6-02.

**Out of scope:** AI calls, LLM prompts, new database tables, worker scheduling, UI dashboards, production data.\
**Acceptance criteria:**
- `npm run typecheck` and relevant PGlite tests pass.
- Every KPI has a written definition and reproducible SQL/implementation.
- Queries are admin-scoped and do not expose customer PII in aggregate results.
- No migration or remote change is required for P6-01 itself.
- A short KPI sign-off note is ready for the client/owner.

**Estimated effort:** 0.5–1 day after environment is available.

---

## 4. Sequencing and Dependencies

```text
Entry Gate (env + migration 025 verified + smoke)
   │
   ├─ P6-01 KPI design spike
   │     └─ P6-02 migration 026
   │           ├─ P6-03 analytics API/UI/export
   │           └─ P6-04 snapshot worker
   │
   ├─ P6-05 lead_scores migration ─ P6-06 scoring service/UI
   │
   ├─ P6-07 automation run audit/guardrails
   │
   └─ P6-08 AI gateway ─ P6-09 AI tables ─ P6-10 summaries/classification
                                │                 └─ P6-11 evaluation
                                └─ P6-12 reply drafts (approval-only)
                                      └─ P6-13 recommendations
                                      └─ P6-14 rule extension
P6-15/16/17 hardening + staging verification after each wave
```

**Parallelizable:** P6-05/06 and P6-08 can start after P6-01 design review; P6-07 can proceed alongside Wave 1. **Hard dependency:** P6-12 cannot ship before P6-08/09 and live consent/notification verification. **No production rollout** without explicit approval and staging evidence.

---

## 5. Testing Strategy for Phase 6

- **Unit/PGlite tests:** KPI calculations, scoring determinism, rule evaluator, suggestion state transitions, provider response parsing (mocked fetch).
- **Database tests:** RLS admin vs non-admin vs anon, grants, idempotency constraints, snapshot upsert, `search_path` checks.
- **Integration tests (live isolated):** admin-only API access, suggestion review, worker trigger, export audit, consent-withdrawn exclusion.
- **Security tests:** cross-customer isolation, non-admin denial, secret not in client bundle, prompt injection treated as data, oversized input rejection, webhook signature failure.
- **Browser tests:** admin analytics dashboard, insight review, consent withdrawal effect, responsive layouts.
- **Operational checks:** worker logs, failure retries, cost/token caps, degraded mode without AI key.

---

## 6. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| AI leaks PII or uses customer data beyond consent | High | Data minimization, consent guard, provider review, no marketing without consent, privacy sign-off before release. |
| AI output causes bad customer communication | High | Suggestion-only storage; mandatory admin approval; existing worker/template/consent path. |
| Hidden authorization bypass in AI endpoints | High | Single admin guard module; RLS on every new table; negative tests for anon/non-admin/cross-customer. |
| Incorrect KPIs mislead decisions | Medium | Versioned definitions, validation against raw counts, freshness labels, client sign-off. |
| Cost/rate overruns from AI calls | Medium | Per-admin/day caps, timeout, circuit breaker, feature flag, audit of token usage. |
| Environment blockers (Docker/remote migration) delay kickoff | Medium | Entry gate explicit; P6-01 designed to run once environment is verified; no dependency on production. |
| Automation runaway loops | High | Idempotency keys, daily caps, no recursive triggers, kill switch, audit and alerts. |

---

## 7. Definition of Done for Phase 6 (Target)

- All Phase 6 migrations applied and verified on staging after backup, with rollback notes.
- Admin-only BI dashboards expose real, documented KPIs with freshness and CSV export.
- Deterministic lead scores are explainable and tested.
- AI summaries/classifications/reply drafts are suggestion-only, reviewed by admins, audited and feature-flagged.
- Automation rules have guardrails, run history, retries and alerts.
- RLS/consent/security tests pass on live isolated environment; browser smoke passes desktop/mobile.
- Runbook and privacy/retention notes delivered; no production changes without explicit approval.

---

## 8. Immediate Next Action

Do not start coding Phase 6 yet. First resolve the Docker Desktop/WSL host issue (or provide an approved test environment), obtain backup + approval to apply migrations `018`–`025` to staging, and run the baseline smoke. When that gate passes, begin **P6-01** exactly as scoped above.
