# Phase 4 Architecture — Communication & Automation Platform

**Date:** December 23, 2026
**Branch:** feature/editorial-luxury-redesign-v2
**Baseline:** Phase 3 (frozen)

---

## 1. Existing Reusable Infrastructure

### Database Tables (Existing, Reusable)
- `notification_jobs` — id, event_key (UNIQUE), recipient_id, category, title, body, action_url, priority, due_at, status (PENDING/DELIVERED/FAILED/SKIPPED), attempts, last_error, created_at, delivered_at
- `notification_attempts` — id, job_id, attempt, status, error, executed_at
- `notifications` — id, job_id (UNIQUE FK), recipient_id, category, title, body, action_url, priority, read_at, created_at
- `notification_preferences` — user_id, in_app, timezone, daily_summary, weekly_summary, summary_hour, sla_hours
- `automation_runs` — id, started_at, completed_at, delivered, failed
- `enquiry_notes` — admin notes on enquiries
- `activity_logs` — append-only audit trail

### Existing Functions (Reusable)
- `queue_admin_event()` — SECURITY DEFINER, queues notification jobs for admin recipients
- `process_notification_jobs(batch_size)` — SECURITY DEFINER, processes pending jobs with retry/backoff
- `run_operational_automation()` — SECURITY DEFINER, runs daily automation (reminders, SLA checks, summaries)

### Existing API Routes (Reusable)
- `/api/admin/operations` — GET (crm/tasks/notifications/settings/analytics), POST (note/enquiry/task/task_update/read/preferences/business/profile)
- `/api/admin/enquiries` — GET, PATCH
- `/api/admin/customers` — GET, POST, DELETE
- `/api/admin/sales` — GET, POST, PATCH
- `/api/admin/site-visits` — GET, POST, PATCH
- `/api/admin/followups` — GET, POST, PATCH
- `/api/admin/analytics` — GET

### Existing Admin Pages (Reusable)
- `/admin/notifications` — notification center (via OperationsWorkspace)
- `/admin/analytics` — analytics dashboard
- `/admin/settings` — workspace settings

### Existing Provider Patterns
- No existing provider SDKs installed (resend, meta WhatsApp)
- No existing service-role client pattern
- Supabase service_role BYPASSRLS available for server-side

---

## 2. Missing Components (Need to Build)

1. **Provider Adapters** — WhatsApp Cloud API and Resend email adapters (none exist)
2. **Template System** — reusable message templates (none exist)
3. **Consent/Channel Preferences** — customer-facing consent tracking (not in schema)
4. **Webhook Receivers** — Meta and Resend webhook endpoints (none exist)
5. **Provider Message ID Storage** — notification_jobs lacks provider_message_id field
6. **Delivery Status Tracking** — notification_jobs lacks delivery_status, read_status fields
7. **Idempotency Keys** — notification_jobs has event_key but no separate idempotency key
8. **Service-Role Client** — no service-role Supabase client pattern exists
9. **Event Generation** — no domain event emission from business workflows
10. **Worker/Queue Runner** — `process_notification_jobs()` exists but no HTTP endpoint or worker trigger

---

## 3. Proposed Changes

### Phase 4.1: Core Infrastructure (No Migration)
- Create `lib/notifications/` directory with types, events, orchestrator, templates, preferences, idempotency
- Create provider adapters: `lib/notifications/providers/whatsapp-cloud.ts`, `lib/notifications/providers/resend-email.ts`
- Create service-role Supabase client in `lib/supabase/admin.ts`
- Create event emission hooks in existing business workflows

### Phase 4.2: Database Extensions (Migration Required)
- Add columns to `notification_jobs`: provider_message_id, delivery_status, channel, template_id, idempotency_key
- Create `notification_templates` table for reusable templates
- Create `notification_webhook_events` table for deduplication
- Create `customer_consent` table for consent tracking (or add columns to customers)

### Phase 4.3: Provider Integration
- Implement WhatsApp Cloud API adapter (template messages, status webhooks)
- Implement Resend email adapter (transactional emails, bounce/complaint webhooks)
- Create webhook receivers: `/api/webhooks/whatsapp`, `/api/webhooks/resend`

### Phase 4.4: Business Workflows
- Enquiry created → email + WhatsApp acknowledgement
- Site visit scheduled/rescheduled → customer confirmation + staff notification
- Site visit reminders → scheduled reminders
- Follow-up assigned → employee notification
- Follow-up reminders → due/overdue notifications
- Sales closed won/lost → internal notification

### Phase 4.5: Admin Communication Center
- Create `/admin/communications` page
- Template management
- Notification preferences
- Provider connection status
- Delivery status tracking

---

## 4. Database Changes (Proposed, Requires Approval)

### New Columns on `notification_jobs`
```sql
ALTER TABLE public.notification_jobs
  ADD COLUMN channel text NOT NULL DEFAULT 'IN_APP' CHECK (channel IN ('IN_APP','EMAIL','WHATSAPP')),
  ADD COLUMN template_id uuid,
  ADD COLUMN provider_message_id text,
  ADD COLUMN delivery_status text NOT NULL DEFAULT 'QUEUED' CHECK (delivery_status IN ('QUEUED','PROCESSING','ACCEPTED','SENT','DELIVERED','READ','FAILED','CANCELLED')),
  ADD COLUMN idempotency_key text,
  ADD COLUMN metadata jsonb;
```

### New Table: `notification_templates`
```sql
CREATE TABLE public.notification_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key text NOT NULL UNIQUE,
  channel text NOT NULL CHECK (channel IN ('EMAIL','WHATSAPP')),
  language text NOT NULL DEFAULT 'en',
  subject text,
  body text NOT NULL,
  required_variables text[] DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  provider_approved boolean NOT NULL DEFAULT false,
  provider_template_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

### New Table: `notification_webhook_events`
```sql
CREATE TABLE public.notification_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  event_id text NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);
```

### New Table: `customer_consent`
```sql
CREATE TABLE public.customer_consent (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('EMAIL','WHATSAPP')),
  consent_type text NOT NULL CHECK (consent_type IN ('TRANSACTIONAL','MARKETING')),
  granted boolean NOT NULL DEFAULT false,
  granted_at timestamptz,
  revoked_at timestamptz,
  source text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, channel, consent_type)
);
```

---

## 5. Environment Variables Required

```env
# Supabase (existing)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

# Meta WhatsApp Business Cloud API
META_WHATSAPP_ACCESS_TOKEN=
META_WHATSAPP_PHONE_NUMBER_ID=
META_WHATSAPP_BUSINESS_ACCOUNT_ID=
META_WHATSAPP_VERIFY_TOKEN=
META_APP_SECRET=
META_GRAPH_API_VERSION=v21.0

# Resend Email
RESEND_API_KEY=
RESEND_FROM_EMAIL=
RESEND_WEBHOOK_SECRET=

# Supabase Service Role (for server-side workers)
SUPABASE_SERVICE_ROLE_KEY=
```

---

## 6. Staging Verification Strategy

1. Use test recipients only (no real customer messages)
2. Use Meta test phone numbers for WhatsApp
3. Use Resend test domain for email
4. Process jobs via manual staging trigger (no cron)
5. Verify webhook signatures with test payloads
6. Test retry and failure scenarios
7. Verify RLS and authorization boundaries

---

## 7. Provider Constraints

### Meta WhatsApp
- Business-initiated messages require approved templates
- 24-hour customer service window for free-form messages
- Template approval takes 24-48 hours
- Rate limits apply per phone number
- Must verify business account

### Resend
- Domain verification required for production sending
- Test domain available for staging
- Webhook signature verification required
- Rate limits apply per API key

---

## 8. Security Requirements

- Service-role credentials stay server-side only
- Webhook signature verification before processing
- Recipient validation before sending
- Template variable validation
- No logging of full message bodies or access tokens
- Consent checks before job creation
- RLS preserved on all tables
- Admin authorization on all endpoints

---

## 9. Implementation Sequence

- Milestone 0 — Reconnaissance and architecture ✅ (this document)
- Milestone 1 — Notification core and event orchestration
- Milestone 2 — Resend email integration
- Milestone 3 — Meta WhatsApp Cloud API integration
- Milestone 4 — Queue, worker, retries and webhooks
- Milestone 5 — Initial business notification workflows
- Milestone 6 — Admin Communication Center
- Milestone 7 — Preferences, consent and security hardening
- Milestone 8 — Staging end-to-end QA and documentation

---

## 10. Constraints (All Respected)

- Preserve Phase 0–3 functionality ✅
- No unnecessary rewrites ✅
- No duplicate database tables ✅
- No weakening RLS or authorization ✅
- No destructive Git commands ✅
- Preserve pre-existing modified and untracked files ✅
- Do not expose credentials ✅
- Do not send real customer messages during development ✅
- Do not use production credentials during staging work ✅
- Do not enable production cron ✅
- No production migrations ✅
- No deployment ✅
- No commit or push ✅

**STOP before applying any material schema change that requires approval.**