# Phase 6 Architecture — AI, Automation and Business Intelligence

**Project:** Viruksham Estates\
**Date:** December 24, 2026\
**Status:** Design only — no Phase 6 code, migration or provider configuration has been added.\
**Principle:** AI and analytics must use the existing Supabase authorization, RLS, consent and audit model. No AI feature may read or write data with broader privileges than the authenticated admin or customer who triggered it.

---

## 1. Phase 6 Requirements

### 1.1 Business goals

1. Give sales/admin staff a trustworthy, consent-aware view of pipeline health, enquiry quality and follow-up performance.
2. Reduce manual triage: classify enquiries, surface likely high-value leads, draft follow-up content for human review.
3. Automate routine CRM actions using configurable rules with retries, audit trails and failure handling.
4. Provide leadership with KPI dashboards (enquiry volume, conversion, response time, site visits, sales by project/source) built from real database data.
5. Keep every AI output explainable, reviewable and attributable; never auto-send marketing or make final customer-affecting decisions without human approval.

### 1.2 Functional requirements

- **Lead scoring and classification:** deterministic baseline score from structured fields (enquiry status, project interest, budget fields if available, response time, source, activity history) plus optional LLM summary/classification; scores stored with model/version and factor breakdown.
- **AI summaries and reply drafting:** generate admin-only enquiry summaries and draft replies. Drafts are stored as suggestions, require an admin to approve/edit before any external send, and inherit consent checks from Phase 4.
- **AI automation rules:** extend `automation_rules` with rule type/action configuration, schedules and guardrails; every execution recorded with trigger, result, errors and idempotency key.
- **Follow-up recommendations:** recommend next action and due date based on enquiry age, status and promised follow-up; admin can accept or dismiss.
- **Business intelligence:** KPI definitions, daily snapshots, filterable dashboards by date range/project/source/status; export as CSV; data freshness indicator.
- **Auditability:** all AI calls and automation runs logged with actor, input reference (IDs, not unnecessary PII), output, status, model/prompt version and timestamp.
- **Feedback loop:** admin can mark AI suggestions useful/not useful/corrected; feedback stored for evaluation only.

### 1.3 Non-functional requirements

- Server-side only AI provider calls; no API keys in browser.
- Admin-only access to analytics/AI endpoints and tables via existing `is_admin()` RLS; customer portal never exposes other customers' data.
- Read model excludes withdrawn marketing consent and respects purpose limitation. Transactional communication remains separate from marketing.
- Time-bounded prompts and model outputs; token/cost caps per day and per admin; rate limiting.
- Graceful degradation: dashboards work from SQL aggregates if the AI provider is unavailable; AI failures never block enquiry/create/update flows.
- Observability: structured server logs without secrets/full message bodies; metrics for AI latency, errors, cost and automation success/failure.
- No direct AI writes to core CRM tables except through validated server services and existing status transitions.

---

## 2. Feature Breakdown

| ID | Feature | Primary user | Phase-6 wave | Dependencies |
|---|---|---|---|---|
| F1 | Analytics read model + KPI queries | Admin/leadership | Wave 1 | Migrations `018`–`025` verified; existing CRM tables |
| F2 | BI dashboard + CSV export | Admin/leadership | Wave 1 | F1 |
| F3 | Deterministic lead scoring | Admin | Wave 2 | F1, `enquiries`/`customers`/`activity_logs` |
| F4 | AI gateway (provider-agnostic) + prompt/version audit | Admin | Wave 2 | Provider credentials, usage policy |
| F5 | Enquiry summary + classification suggestions | Admin | Wave 3 | F4, F3 |
| F6 | Reply drafting with mandatory human approval | Admin | Wave 3 | F4, F5, existing consent/notification pipeline |
| F7 | Follow-up recommendation engine | Admin | Wave 3 | F3, enquiry tasks/followups |
| F8 | Automation rule engine extension (conditions/actions/guards) | Admin | Wave 4 | Migration `025` `automation_rules`; worker |
| F9 | AI/automation evaluation + feedback dashboard | Admin | Wave 4 | F4–F8 |
| F10 | Consent-aware customer insight for portal (future) | Customer | Later | Phase 5 live verification; privacy review |

---

## 3. System Architecture

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Next.js App Router                                                   │
│  /admin/analytics      /admin/insights      /admin/automation       │
│  Admin UI (server components + admin APIs)                           │
└───────────────┬──────────────────────────────────────────────────────┘
                │ authenticated session (Supabase SSR), is_admin() checks
                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Phase 6 Service Layer (server-only, lib/intelligence/*)              │
│  - auth guard (reuse getAdminUser)                                   │
│  - KPI/analytics service       - lead scoring service                │
│  - AI gateway (provider       - suggestion/review workflow           │
│    adapters, prompt registry)  - automation rule runner              │
│  - consent/purpose guard       - export service                      │
└───────────────┬──────────────────────────────────────────────────────┘
                │ server-side Supabase clients (SSR for admin actions,
                │ service-role only for worker/queue where unavoidable)
                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Supabase PostgreSQL + RLS + pg_cron/worker + Storage                 │
│  Existing: enquiries, customers, followups, sales, site_visits,      │
│  activity_logs, consent_records, notification_jobs, automation_rules │
│  New (proposed): ai_runs, ai_suggestions, lead_scores,               │
│  analytics_daily_snapshots, automation_rule_runs                     │
└───────────────┬──────────────────────────────────────────────────────┘
                │ outbound HTTPS (server only; provider adapter)
                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ External AI provider (env-configured; never called from browser)     │
│  Request: minimized, consent-filtered fields + prompt version        │
│  Response: structured JSON; validated by Zod; stored as suggestion   │
└──────────────────────────────────────────────────────────────────────┘
```

### 3.1 Boundaries

- **Read path (BI):** admin session → `/api/admin/analytics/*` → SQL/RPC aggregates filtered by RLS; no raw PII in dashboard responses where aggregates suffice.
- **Write path (AI/automation):** admin action or authenticated worker → server service → validation/RPC → tables with RLS; AI outputs land in suggestion tables, not directly in customer-facing or notification tables.
- **Worker path:** existing `/api/notifications/worker` and scheduler call internal service functions; Bearer `WORKER_SECRET` only; worker execution idempotent and bounded.

---

## 4. Database Additions (Proposed — Requires Approval)

New migration(s) should be additive, numbered after `025`, with RLS enabled, `search_path` pinned on functions, and no direct `anon` access.

### 4.1 `ai_runs` (audit of model calls)

- `id uuid pk`, `actor_id uuid null references profiles`, `run_type text` (`CLASSIFY`, `SUMMARY`, `DRAFT_REPLY`, `LEAD_SCORE_EXPLANATION`), `entity_type text`, `entity_id uuid`, `provider text`, `model text`, `prompt_version text`, `input_hash text`, `input_meta jsonb` (IDs and minimal features, no full PII bodies), `output jsonb`, `status text` (`PENDING`,`SUCCEEDED`,`FAILED`,`REJECTED`), `error_code text`, `latency_ms int`, `token_usage jsonb`, `created_at`, `completed_at`.
- RLS: admin-only SELECT; inserts via service role/server function; no client writes.

### 4.2 `ai_suggestions` (human-in-the-loop outputs)

- `id uuid pk`, `ai_run_id uuid`, `entity_type text` (`ENQUIRY`,`CUSTOMER`,`FOLLOWUP`), `entity_id uuid`, `suggestion_type text` (`SUMMARY`,`CLASSIFICATION`,`REPLY_DRAFT`,`NEXT_ACTION`,`SCORE_EXPLANATION`), `content jsonb`, `confidence numeric`, `status text` (`NEW`,`ACCEPTED`,`EDITED`,`DISMISSED`,`EXPIRED`), `reviewed_by uuid references profiles`, `reviewed_at`, `created_at`.
- Unique partial index on `(entity_type, entity_id, suggestion_type)` where `status='NEW'` if dedupe needed.
- RLS: admin-only SELECT/UPDATE of review fields via server RPC; inserts by server service.

### 4.3 `lead_scores`

- `enquiry_id uuid pk references enquiries(id) on delete cascade`, `score integer check 0..100`, `band text` (`COLD`,`WARM`,`HOT`), `factors jsonb` (deterministic feature contributions), `model_version text`, `computed_at`, `computed_by uuid null`.
- Explainable: each factor stores name, value, weight; no opaque number.
- RLS admin-only; recompute via SECURITY DEFINER RPC or server service.

### 4.4 `analytics_daily_snapshots`

- `snapshot_date date`, `metric_key text`, `dimension_key text default 'ALL'`, `dimension_value text default 'ALL'`, `value numeric`, `computed_at`, primary key `(snapshot_date, metric_key, dimension_key, dimension_value)`.
- Aggregates only; no PII. RLS admin-only SELECT; writes service role/scheduler.
- KPI definitions documented in code (`lib/intelligence/kpis.ts`) and versioned.

### 4.5 `automation_rule_runs` (or extend `automation_runs`)

- `id uuid pk`, `rule_id uuid references automation_rules(id) on delete cascade`, `trigger_source text`, `started_at`, `completed_at`, `status text` (`RUNNING`,`SUCCEEDED`,`FAILED`,`SKIPPED`), `processed_count int`, `error text`, `idempotency_key text unique`, `metadata jsonb`.
- Existing `automation_rules` (migration `025`) has `id, name, description, enabled, interval_minutes, retry_policy, retry_count, last_executed_at, execution_count, success_count, failure_count, created_at, created_by`. Extend later with `rule_type`, `conditions jsonb`, `actions jsonb`, `max_runs_per_day`, `requires_approval` after review.
- RLS admin-only read; worker executes via service role.

### 4.6 Security/grants

- All new tables: `ENABLE ROW LEVEL SECURITY`; revoke all from `PUBLIC`/`anon`; admin-only policies using `public.is_admin()`; worker uses service role only server-side; customer roles get no access to AI/BI tables.
- Functions: `SET search_path = public, pg_temp`; revoke execute from `PUBLIC`/`anon`; grant only required role.

---

## 5. API and Service Design

### 5.1 API routes (all admin-only unless noted)

| Route | Method | Purpose | Authorization / safeguards |
|---|---|---|---|
| `/api/admin/analytics/overview` | GET | KPI cards, trends, funnel by date range | `getAdminUser()`; strict date range cap (e.g., 365 days); RLS + aggregate queries. |
| `/api/admin/analytics/export` | GET | CSV export of aggregate data | Admin-only; streamed response; no secrets/PII columns unless required; audit log entry. |
| `/api/admin/insights/enquiries/[id]` | GET | Latest summary, classification, suggestions for enquiry | Admin-only; entity access via RLS; returns suggestion status. |
| `/api/admin/insights/suggestions/[id]/review` | POST | Accept/edit/dismiss a suggestion | Admin-only; validates transition; records reviewer; never auto-sends. |
| `/api/admin/analytics/recompute` | POST | Trigger snapshot/score refresh | Admin-only or worker Bearer; idempotent; rate-limited; records `automation_rule_runs`. |
| `/api/internal/ai/run` (internal only) | POST | Worker executed AI job | `WORKER_SECRET` Bearer; server-to-server; job id; token/cost guard; no public CORS. |
| `/api/webhooks/*` | POST | Existing provider webhooks | Existing signature checks remain unchanged. |

### 5.2 Service modules

- `lib/intelligence/auth.ts` — wraps `getAdminUser()` and enforces admin role for every service entry point.
- `lib/intelligence/kpis.ts` — single source of truth for metric names, definitions, SQL/RPC mapping.
- `lib/intelligence/analytics.ts` — parameterised queries/snapshots; consent-aware filtering; no raw PII unless admin view requires it.
- `lib/intelligence/scoring.ts` — deterministic scoring engine; explainable factors; versioned.
- `lib/intelligence/ai-gateway.ts` — provider-agnostic interface `generateStructured(task, input, schema)`; timeout, retries, rate/cost caps, redaction; returns validated JSON or typed error. Prompt templates in `lib/intelligence/prompts.ts` with version IDs.
- `lib/intelligence/suggestions.ts` — create/review suggestions, audit `ai_runs`.
- `lib/intelligence/automation-rules.ts` — evaluate conditions/actions, enforce `requires_approval`, execute through existing automation functions.
- `lib/intelligence/consent.ts` — helper ensuring marketing-purpose analysis/sends respect `consent_records`; AI insight generation must not use withdrawn consent data for marketing purposes.

### 5.3 Integration with existing modules

- Reuse `lib/auth/admin.ts` for authorization, `lib/supabase/server.ts` for admin-scoped queries, `lib/supabase/admin.ts` only in worker/server jobs.
- Reuse `lib/notifications/*` for any approved outbound message; never bypass `notification_jobs`, consent checks or templates.
- Reuse `lib/automation/*` for operational execution and `activity_logs` for audit events.
- Reuse existing `analytics` admin route only after aligning its queries with the new KPI service (avoid duplicate metric logic).

---

## 6. AI Integration Approach

1. **Provider-agnostic gateway:** env-configured provider (e.g., one LLM API) behind `generateStructured()`; no vendor SDK types leak into app code. If no key is configured, AI features are disabled with clear admin state; deterministic scoring and BI still work.
2. **Tasks in priority order:**
   - Enquiry classification into existing categories/priorities (validate against allowed enums; low confidence returns `UNKNOWN`).
   - Enquiry summary from structured fields and notes; max input size; omit phone/email unless required.
   - Reply draft using approved templates/context; always stored as `ai_suggestions` and requires admin acceptance + existing consent/worker path.
   - Explanation of deterministic lead score (not the score itself); the numeric score remains rule-based and auditable.
3. **Prompt and model governance:** prompts stored in versioned code; model name/version and prompt version stored in `ai_runs`; structured JSON schema validated by Zod; reject/repair invalid output once; never execute model output as SQL/code.
4. **Privacy minimization:** send only necessary fields; hash identifiers or use opaque IDs where possible; redact phone/email from prompts unless the task truly needs them; no sensitive personal data beyond what the customer provided for the enquiry purpose.
5. **Cost and abuse controls:** per-admin/per-day token and call quotas; timeout (e.g., 20s); bounded retries; circuit breaker; usage recorded in `ai_runs`.
6. **Human review:** all AI suggestions show model/prompt version, confidence and editable content; no auto-send, no auto-status changes of customer-facing records without admin action (except deterministic automation rules explicitly configured and audited).

---

## 7. Automation Architecture

- **Rule model:** deterministic rules first (conditions on enquiry status/age/source/project, follow-up due dates, SLA thresholds, site-visit outcomes). Optional AI suggestions can enrich a rule, but rule actions remain explicit.
- **Scheduling:** existing worker endpoint/`run_operational_automation()` remains the execution path; pg_cron optional and still not enabled in production. Each rule execution uses an idempotency key stored in `automation_rule_runs`.
- **Execution flow:**
  1. Rule triggers (schedule/manual/event).
  2. Server validates admin or worker auth.
  3. Load rule, check `enabled` and daily guardrails, compute eligible entities with RLS/consent filters.
  4. Execute bounded action (create task, queue notification, recompute score); record counts/errors.
  5. Update `last_executed_at`, counters; write `activity_logs` and `automation_rule_runs`.
  6. Failed actions retry per rule policy with backoff; exhausted retries raise an admin alert via existing `queue_admin_event`.
- **Safety:** no uncontrolled loops (events do not retrigger same rule indefinitely); max batch size; approval-required flag for customer-visible actions; kill switch by disabling rule; audit every state transition.

---

## 8. Business Intelligence and Analytics Design

### 8.1 KPI catalogue (initial)

| KPI | Definition | Grain / filters |
|---|---|---|
| New enquiries | Count of enquiries created | Day/week/month; project, source, status |
| Response time | Median time from enquiry created to first admin contact/status change | Period; assigned admin |
| Conversion rate | Enquiries reaching `CONVERTED`/closed-won defined statuses ÷ total enquiries | Period; project/source |
| Site visits | Scheduled/completed/cancelled counts | Period; project |
| Pipeline value | Sum of agreed sales value + open enquiries estimated value (if field available) | Period; project |
| Follow-up SLA compliance | On-time follow-ups ÷ due follow-ups | Period; admin |
| Lead score distribution | Count by HOT/WARM/COLD and score band | Period; source/project |
| AI adoption (internal) | Suggestions accepted/edited/dismissed and thumbs feedback | Period; task type |

Only use fields that exist and are verified; unavailable metrics stay hidden, not mocked.

### 8.2 Storage and computation

- Real-time aggregate queries for small date ranges; `analytics_daily_snapshots` for fast long-range dashboards and trends.
- Snapshot job runs daily via worker; stores only aggregates (no customer PII).
- Dashboard shows `computed_at` freshness; filters applied consistently; empty states when no data.
- Exports are CSV with safe encoding and admin audit entry; no bulk customer PII by default.

### 8.3 Data quality

- Validate metrics against direct table counts during rollout.
- Timezone: business timezone default `Asia/Kolkata` (existing settings) for daily buckets.
- Document any definition ambiguity (e.g., conversion stage) with client before locking dashboards.

---

## 9. Security and Privacy Requirements

1. **Authorization:** every admin API/service calls `getAdminUser()` and verifies `isAdmin`; database RLS uses `public.is_admin()`; no AI/BI route available to `anon` or non-admin `authenticated`.
2. **RLS/grants:** new tables private by default (`REVOKE ALL ... PUBLIC, anon`), admin-only policies; `service_role` used only in server-side jobs; never exposed in client bundles.
3. **Consent:** marketing-purpose AI analysis/sends check `consent_records` via customer ownership (`customers.profile_id`); transactional admin insights must not be repurposed for marketing; withdrawn consent excluded from marketing audiences.
4. **Data minimization:** prompts/suggestions store only what is needed; logs avoid secrets, access tokens and full message bodies; do not send PII to provider when IDs/structured features suffice.
5. **Webhook/worker security:** existing Bearer secret and signature checks unchanged; AI internal worker uses same secret mechanism; rate-limit and audit.
6. **Model safety:** validate model output with strict schemas; treat as untrusted input; no automatic execution, no automatic outbound messages, no privilege changes from AI output.
7. **Auditability:** immutable `activity_logs` entries for rule config changes, suggestion reviews, exports and AI runs; retention policy agreed with client.
8. **Privacy compliance:** document lawful basis, data retention, third-party processor details and opt-out for AI-assisted marketing; customer consent page/notice updated before customer-facing AI features.
9. **Testing:** negative tests for non-admin access, cross-customer data, consent withdrawal, prompt injection, oversized input, provider timeout and invalid JSON before enabling AI features.

---

## 10. Implementation Sequence (Summary)

1. **Wave 0 — Entry gate:** repair local/staging environment, apply/verify migration `025`, run baseline smoke and provider tests.
2. **Wave 1 — BI foundation:** additive migration `026` (analytics snapshots + read RPCs), KPI service, admin analytics API, dashboard, export. No AI provider needed.
3. **Wave 2 — Deterministic intelligence:** lead scoring table/RPC/engine, explainable factors; rule run auditing; no LLM needed.
4. **Wave 3 — AI gateway and suggestions:** provider adapter, prompt registry, `ai_runs`/`ai_suggestions`, admin review UI, enquiry summaries/classification; feature flag gated.
5. **Wave 4 — Automation and drafting:** follow-up recommendations, reply drafts with approval-only workflow, rule engine extension and guardrails.
6. **Wave 5 — Evaluation and hardening:** feedback capture, quality/cost dashboards, security/privacy review, load/timeout tests, staging verification, documentation.

Detailed tasks, acceptance criteria and the first task are in `PHASE_6_IMPLEMENTATION_PLAN.md`.
