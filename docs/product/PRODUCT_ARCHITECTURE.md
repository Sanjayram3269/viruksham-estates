# Product Architecture — Viruksham Estates

**Date:** December 22, 2026
**Branch:** feature/editorial-luxury-redesign-v2
**Audience:** Product team, engineering team, stakeholders
**Purpose:** Target platform architecture and user journeys

---

## 1. Platform Overview

### 1.1 Four Connected Experiences

| Experience | Route Group | Purpose | Status |
|------------|-------------|---------|--------|
| A. Public website | `/`, `/projects`, `/projects/[slug]`, `/about`, `/contact`, `/journal`, `/founder-journey` | Customer-facing brand experience | EXISTS_AND_WORKS |
| B. Customer portal | `/portal/*` | Customer-facing self-service area | NOT_IMPLEMENTED |
| C. Admin and business operations | `/admin/*` | Business management workspace | EXISTS_AND_WORKS (partial) |
| D. Intelligence, communication and automation | `/api/admin/operations`, worker functions | Notification system, automation, analytics | EXISTS_AND_WORKS (core logic) |

---

## 2. Target Architecture Diagram

```
Public Website (Browser)
     ↑ Supabase browser client (partial publishable key)
     |
[Supabase Platform] ←→ PostgreSQL + Auth + Storage
     ↑
Admin Dashboard (Server/Supabase SSR)
     ↑
Customer Portal (Browser - separate auth flow)
```

### 2.1 Core Data Flows

| Flow | Description | Owner |
|------|-------------|-------|
| Visitor → Project discovery → Project details → Enquiry → Confirmation | Public user journey | Frontend team |
| Admin login → View enquiry → Assign lead → Add note → Create follow-up → Complete follow-up | Admin user journey | Admin team |
| New enquiry → Notification job → Provider response → Delivery update → Audit history | Communication pipeline | Backend/DevOps |
| Customer login → View own project → Open document → Request site visit → View confirmation | Customer user journey | Future implementation |

### 2.2 Security Model

| Layer | Mechanism | Details |
|-------|-----------|---------|
| Auth | Supabase Auth (email/password) | Admin accounts only; no self-registration |
| RLS | Row-level security on all 24 tables | Policies enforced at database level |
| Function | SECURITY DEFINER functions | `is_admin()`, `protect_enquiry_submission()`, etc. |
| Search path | Fixed `SET search_path = public, pg_temp` | Prevents search_path injection |
| Privilege grants | service_role only for operational tables/functions | anon/authenticated denied |
| Table grants | anon: SELECT on published content only | authenticated: full access to CRM entities |
| Audit | Append-only activity_logs | No UPDATE/DELETE policies |

### 2.3 Session Management

| Component | Flow | Status |
|-----------|------|--------|
| Admin login | POST to `/admin/login` → Supabase Auth → `getAdminUser()` → redirect to `/admin/dashboard` | EXISTS_AND_WORKS |
| Admin session | Supabase SSR client (`lib/supabase/server.ts`) | EXISTS_AND_WORKS |
| Browser client | Supabase JS client with publishable key (no service-role) | EXISTS_AND_WORKS |
| Customer session | Not implemented | NOT_IMPLEMENTED |

---

## 3. User Journeys

### 3.1 Public User Journey: Visitor → Project Discovery → Enquiry

```
Step 1: Visitor lands on / (homepage)
  → Hero section, brand introduction
  → Featured works carousel
  → Journal preview

Step 2: Visitor clicks "Explore Projects"
  → Navigates to /projects
  → Published project grid displays
  → Category/status filters
  → Search (future)
  → Pagination (future)

Step 3: Visitor clicks project card
  → Navigates to /projects/[slug]
  → Project detail page displays
  → Hero photography/video
  → Project introduction
  → Specifications (future)
  → Amenities (future)
  → Gallery (future)
  → Floor plans (future)
  → Masterplan (future)
  → Location and nearby facilities (future)
  → Construction progress (future)
  → Brochure download (future)
  → Enquiry CTA form

Step 4: Visitor submits enquiry
  → Contact form (name, email, phone, message)
  → Consent checkbox (required)
  → Form validation
  → Trigger protect_enquiry_submission()
    • Field validation (name, email, phone, message)
    • Rate limiting (5 per contact/15 min)
    • Project acceptance check
  → Success state displayed
  → Notification job created (queue_admin_event)
  → Email/WhatsApp acknowledgement (future)

Step 5: Enquiry appears in admin
  → Admin dashboard → Enquiries
  → New enquiry banner
  → Assigned to admin (or stays unassigned)
  → Status: NEW

Step 6: Admin follows up
  → Admin updates enquiry status
  → Enquiry audit log created
  → Follow-up task created
  → Notification sent to assigned admin
```

### 3.2 Admin User Journey: Admin Login → Lead Follow-up

```
Step 1: Admin navigates to /admin/login
  → Email/password form
  → Supabase Auth sign-in
  → getAdminUser() verification
  → Redirect to /admin/dashboard

Step 2: Admin dashboard overview
  → Total enquiries count
  → New enquiries count
  → Follow-ups due
  → Recent activity

Step 3: Admin views enquiries
  → Navigates to /admin/enquiries
  → List of all enquiries (RLS filtered by is_admin())
  → Search, date range, status filter
  → Assign to self or colleague
  → Update status (NEW → IN_REVIEW → CONTACTED → ...)

Step 4: Admin adds note to enquiry
  → Open enquiry detail
  → Add note via enquiry_notes table
  → note_audit trigger fires
  → activity_log entry: NOTE_ADDED

Step 5: Admin creates follow-up task
  → Create followup record
  → assigned_to: admin who will own it
  → due_date: configurable
  → reminder_minutes: 60 default
  → status: PENDING

Step 6: Admin completes follow-up
  → Update followup status to COMPLETED
  → activity_log entry: FOLLOWUP_COMPLETED
  → notification job may fire (reminder delivered)
```

### 3.3 Communication Pipeline: New Enquiry → Delivery

```
Trigger: Public enquiry form submission
  → validate_public_enquiry() trigger fires
    • Field validation
    • Rate limiting (5 per contact/15 min)
    • project_id acceptance check
  → enquiry inserted with status=NEW
  → enquiry_rate_windows updated

Immediate: queue_admin_event() called from protect_enquiry_submission()
  → event_key: 'enquiry:'||enquiry_id
  → category: TEST (or appropriate)
  → title, body: configured
  → action_url: '/admin/enquiries'
  → priority: NORMAL
  → recipient: admin profiles (in_app=true preference)
  → INSERT INTO public.notification_jobs

Worker: process_notification_jobs() runs every minute (cron or manual)
  → SELECT pending jobs WHERE due_at <= now()
  → Check notification_preferences (in_app)
  → INSERT INTO public.notifications (if preference enabled)
  → UPDATE notification_jobs SET status='DELIVERED'
  → INSERT INTO notification_attempts (DELIVERED)
  → activity_log entry (if TG_TABLE_NAME in enquiries/projects)

Worker: run_operational_automation() runs manually or via cron
  → DELETE old enquiry_rate_windows (>1 day)
  → FOR each pending task WHERE due_at - reminder_minutes <= now()
    • queue_admin_event('task:'||t.id||':')
    • Follow-up due/overdue classification
  → FOR each admin profile
    • Check SLA on uncontacted enquiries
    • queue_admin_event('uncontacted:'||e.id)
    • Daily/weekly summary if hour matches
  → CALL process_notification_jobs(100)

End state: notification_jobs table updated
          automation_runs table: 1 row per execution
          delivered: N count
          failed: M count
          run_id: UUID
```

---

## 4. Database Architecture

### 4.1 Table Groups

| Group | Tables | Purpose | RLS | Access |
|-------|--------|---------|-----|--------|
| Core content | projects, project_media, project_units, construction_services, journal_posts, company_timeline, team_members, testimonials | Public website data | ENABLED | anon: SELECT published; authenticated: ALL |
| Enquiry system | enquiries, enquiry_notes, enquiry_tasks, enquiry_rate_windows | Public contact and CRM linkage | ENABLED | anon: INSERT with consent; authenticated: ALL |
| CRM entities | customers, site_visits, sales, followups, activity_logs | Internal business data | ENABLED | authenticated: SELECT/INSERT; admin: ALL |
| Automation | notification_preferences, notification_jobs, notifications, notification_attempts, automation_runs | Communication pipeline | ENABLED | authenticated: SELECT; admin: ALL |

### 4.2 Key Relationships

| Parent | Child | Type | On Delete |
|--------|-------|------|-----------|
| profiles → project_units (via sales.unit_id) | FK | SET NULL (unit correction) |
| projects → project_media | FK | CASCADE |
| projects → project_units | FK | CASCADE (units removed with project) |
| enquiries → project_id | FK | SET NULL |
| enquiries → construction_service_id | FK | SET NULL |
| enquiries → enquiry_notes | FK | CASCADE |
| enquiries → enquiry_tasks | FK | CASCADE |
| customers → enquiries | FK | SET NULL |
| customers → site_visits | FK | CASCADE |
| site_visits → customers | FK | CASCADE |
| site_visits → projects | FK | SET NULL |
| sales → customers | FK | RESTRICT (cannot delete customer with sales) |
| sales → projects | FK | RESTRICT (cannot delete project with sales) |
| sales → project_units | FK | SET NULL (unit merge) |
| followups → customers | FK | CASCADE |
| followups → profiles | FK | SET NULL |
| activity_logs → profiles | FK | SET NULL |
| notification_jobs → profiles | FK | CASCADE |
| notifications → profiles | FK | CASCADE |
| notification_attempts → notification_jobs | FK | — (append-only) |

### 4.3 Function Call Chain (Operational)

```
run_operational_automation()
  → DELETE enquiry_rate_windows (>1 day)
  → FOR each pending task (due_at - reminder_minutes <= now())
    • queue_admin_event('task:'||t.id||':', ..., t.assigned_to, priority)
  → FOR each admin profile
    • Check SLA on uncontacted enquiries (created_at < now() - SLA hours)
    • queue_admin_event('uncontacted:'||e.id, ...)
    • Daily summary if hour matches summary_hour
    • Weekly summary if conditions met
  → process_notification_jobs(100)
```

### 4.4 Index Strategy

| Table | Index | Purpose |
|-------|-------|---------|
| projects | idx_projects_public_filter(category, status, is_published, display_order) | Public catalogue query |
| projects | idx_projects_slug(slug) | Unique slug lookup |
| enquiries | idx_enquiries_status_date(status, created_at DESC) | CRM inbox view |
| enquiry_tasks | idx_enquiry_tasks_due(due_at) WHERE status='PENDING' | Follow-up task list |
| notification_jobs | idx_notification_jobs_due(due_at) WHERE status='PENDING' | Worker job queue |
| notification_jobs | notification_jobs_due(job_id) | Inbox per recipient |
| customers | idx_customers_phone(phone) | Deduplication |
| customers | idx_customers_email(email) | Secondary lookup |
| followups | idx_followups_due(assigned_to, status, due_date) | Overdue detection |
| sales | idx_sales_pipeline(stage, assigned_to) | Admin workload view |
| project_media | idx_project_media_project(project_id, display_order) | Gallery ordered retrieval |
| journal_posts | idx_journal_posts_published(is_published, published_at DESC) | Article listing |

### 4.5 Storage Architecture

| Bucket | Purpose | Access |
|--------|---------|--------|
| project-media | Project images, videos, masterplans, brochures | Admins upload; public reads via RLS on project_media |
| documents | Customer documents, brochures | Future: private storage, signed URLs |
| testimonials | Client headshots | Admins upload |

### 4.6 Migration History

| Migration | Applied | Purpose |
|-----------|---------|---------|
| 001_enums.sql | YES | ENUM types for project/category/status etc. |
| 002_profiles_and_auth.sql | YES | profiles table, is_admin() function, self-elevation prevention |
| 003_public_content.sql | YES | projects, journal_posts, company_timeline, team_members, testimonials |
| 004_enquiries.sql | YES | enquiries table, public enquiry insert with consent |
| 005_crm.sql | YES | customers, site_visits, sales, followups, activity_logs |
| 006_indexes.sql | YES | Performance indexes |
| 007_rls.sql | YES | RLS enabled on all tables, policy definitions |
| 008_operations.sql | LOCAL ONLY | Operational platform (9 new tables, functions, triggers, columns, constraints) |
| 008 on production | NO | Not applied; staging only |

---

## 5. Design System Architecture

### 5.1 Design Tokens

```
File: lib/design-tokens.ts
- Colours: --charcoal, --warm-limestone, --ivory, --champagne, --muted-bronze, --brand-green
- Typography: --font-cormorant (serif), --font-manrope (sans)
- Spacing: 4px base unit (scale: 4, 8, 12, 16, 24, 32, 48, 64)
- Border radii: 4px, 8px, 12px, 16px
- Shadows: none, soft, elevated
- Transitions: 150ms, 250ms, 350ms
```

### 5.2 Component Library

| Category | Components | Status |
|----------|-----------|--------|
| Layout | Container, Section, Grid | EXISTS_AND_WORKS |
| Typography | Heading, Kicker, Body | EXISTS_AND_WORKS |
| Buttons | btn-editorial (primary, dark, outline), btn-dark | EXISTS_AND_WORKS |
| Forms | Input, Select, Textarea, Checkbox | EXISTS_AND_WORKS |
| Feedback | EmptyState, LoadingSkeleton, ErrorBoundary | EXISTS_AND_WORKS (partial) |
| Navigation | Header, NavLink, Breadcrumbs | EXISTS_AND_WORKS |
| Media | ProjectCard, ProjectMedia, ImageWithFallback | EXISTS_AND_WORKS |
| Admin | AdminNavLink, AdminSignOutBrandMark, ShieldCheck | EXISTS_AND_WORKS |
| Icons | lucide-react set (Users, CalendarDays, ChartNoAxesCombined, Hammer, ShieldCheck, LockKeyhole, etc.) | EXISTS_AND_WORKS |

### 5.3 Visual Direction

```
Core palette:
- Charcoal (#14261d) — primary text/background
- Warm limestone (ivory off-white) — secondary backgrounds
- Champagne (#ffd7a5) — accent, highlights
- Muted bronze (#b89a7a) — tertiary accents
- Brand green (#246b37) — preserved logo only, sparing use
- Black/white for photography contrast

Typography hierarchy:
- Display: Cormorant Garamond 6.4vw clamp(3rem, 6.4vw, 5.75rem)
- Headings: Cormorant Garamond 4-5rem
- Section eyebrow: Manrope uppercase 9px
- Body: Manrope 15px leading-8
- Caption: Manrope 9px uppercase tracking-[.12em]

Editorial style:
- Generous whitespace (ivory/cream backgrounds)
- High-quality architectural photography
- Minimal animation (purposeful only)
- Clear visual hierarchy
- Accessible colour contrast
- Reduced-motion support
```

---

## 6. Authentication and Authorization Architecture

### 5.1 Admin Authentication

| Component | Flow | Security |
|-----------|------|----------|
| Login page | `/admin/login` | Supabase Auth email/password |
| Session verification | `getAdminUser()` from `@/lib/auth/admin` | Returns profile, isAdmin, errorCode |
| Protected shell | `ProtectedAdminShell` component | Redirects if !isAdmin || !profile |
| Role enforcement | `is_admin()` function + trigger `prevent_role_self_elevation` | superadmin only creates superadmin; regular admins own profile only |
| Session expiry | Supabase Auth session | Automatic refresh |

### 5.2 RLS Policy Architecture

```
All 24 tables: ENABLE ROW LEVEL SECURITY

PUBLIC (anon):
  - projects: SELECT WHERE is_published = true
  - project_media: SELECT WHERE parent project is published
  - project_units: SELECT WHERE parent project is published
  - construction_services: SELECT WHERE is_published = true
  - journal_posts: SELECT WHERE is_published = true AND published_at <= now()
  - company_timeline: SELECT WHERE is_published = true
  - team_members: SELECT WHERE is_published = true
  - testimonials: SELECT WHERE is_published = true
  - enquiries: INSERT TO anon WITH CHECK (consent=true AND status='NEW' AND priority='NORMAL' AND assigned_to IS NULL AND source='WEBSITE')

AUTHENTICATED (non-admin):
  - profiles: SELECT (own only via is_admin check)
  - All CRM entities: SELECT/INSERT/UPDATE/DELETE blocked by is_admin() USING clause
  - enquiries: INSERT blocked (WITH CHECK requires is_admin() indirectly through policy)
  - Actually: authenticated has SELECT, INSERT, UPDATE, DELETE on CRM entities per migration 007 grants
  - BUT all admin policies use USING (public.is_admin()) — so authenticated non-admin gets 0 rows

ADMIN (is_admin() = true):
  - All tables: FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())
  - Full read/write access to all tables
  - Cannot be bypassed by client-side checks

SERVICE_ROLE:
  - Bypasses RLS (BYPASSRLS attribute)
  - Granted explicit SELECT, INSERT, UPDATE, DELETE on operational tables (migration 008)
  - Granted EXECUTE on queue_admin_event, process_notification_jobs, run_operational_automation, update_enquiry, duplicate_project
  - Can call all SECURITY DEFINER functions
```

### 5.3 Role Hierarchy

| Role | profiles.role | Can access admin | Can submit enquiry (anon) | Can read published | CRM write access |
|------|---------------|------------------|---------------------------|---------------------|-------------------|
| Superadmin | superadmin | ✅ All | ✅ (via public form) | ✅ | ✅ All |
| Admin | admin | ✅ All | ✅ (via public form) | ✅ | ✅ All |
| Authenticated (non-admin) | (no profile) | ✅ 0 rows (is_admin() returns false) | ✅ (via public form) | ✅ published only | ✅ 0 rows (is_admin() blocks) |
| Anon | N/A | ✅ 0 rows | ✅ published content only | ✅ published only | ✅ 0 rows |

---

## 6. Communication and Automation Architecture

### 6.1 Notification Pipeline

```
+---------------------+
| New enquiry form    |
+----------+----------+
             |
             v
+---------------------+     +----------------------+
| protect_enquiry_sub()|     | queue_admin_event()   |
|   trigger           |----->| (SECURITY DEFINER)   |
+----------+----------+     +----------+-----------+
             |                     |
             v                     v
  enquiry_rate_windows   INSERT INTO notification_jobs
             |                     (event_key, recipient_id, ...)
             v                     |
       rate limit check       |
             v                     v
           +----------------+   +--------------------+
           | process_jobs() |   | run_automation()   |
           | (scheduled/cron)|   | (manual or cron)   |
           +--------+-------+   +--------+-----------+
                    |                  |
                    v                  v
          UPDATE notification_jobs    DELETE old rate windows
          SET status=DELIVERED        FOR each pending task
          INSERT INTO notifications   FOR each admin profile:
            • Check in_app preference
            • Check SLA on uncontacted
            • Daily/weekly summaries
            • queue_admin_event calls
                    |
                    v
          automation_runs: 1 row
          delivered: N count
          failed: M count
          run_id: UUID
```

### 6.2 Provider Integration Points

| Provider | Integration Point | Status |
|----------|-------------------|--------|
| Email service (SendGrid, SES, etc.) | Enquiry acknowledgement, admin notifications, follow-up reminders | NOT_IMPLEMENTED |
| WhatsApp Business Cloud API | New enquiry notifications, customer acknowledgements, site-visit confirmations | NOT_IMPLEMENTED |
| Webhook endpoints | Delivery status, failed-message handling, retry handling | NOT_IMPLEMENTED |

### 6.3 Configuration Model

| Setting | Table | Default | Purpose |
|---------|-------|---------|---------|
| Notification preferences | notification_preferences | in_app=true, timezone=Asia/Kolkata, daily_summary=true, weekly_summary=true, summary_hour=9, sla_hours=24 | Per-user notification settings |
| Business settings | business_settings | business_name=Viruksham Estates, timezone=Asia/Kolkata, followup_hours=24 | Global business configuration |
| Queue function priorities | queue_admin_event | NORMAL, HIGH, URGENT | Job priority levels |

---

## 7. Customer Portal Architecture (Target State)

### 7.1 Route Group

```
/portal/login          → Authentication
/portal/register       → Registration/invitation
/portal/dashboard      → Customer dashboard
/portal/projects       → Customer project view
/portal/bookings       → Booking records
/portal/documents      → Time-limited document access
/portal/updates        → Construction updates
/payments              → Payment records (read-only)
/site-visits           → Site visit scheduling
/support               → Support request system
/profile               → Customer profile
```

### 7.2 Customer Dashboard

```
- Welcome message (personalized)
- Associated project (link to project detail)
- Booking status (if applicable)
- Upcoming appointments (from site_visits)
- Latest construction updates (from project_media)
- Outstanding support requests (from support requests)
- Recent notifications (from notifications table, filtered by recipient_id)
```

### 7.3 Customer Project View

```
- Project information (read-only, published data)
- Approved project documents (signed URLs from project_media)
- Construction progress (images/video from project_media)
- Important updates (activity_log entries for this project)
- Assigned contact information (admin name/email from profiles)
```

### 7.4 Document Access

```
- Private Supabase Storage bucket
- Time-limited signed URLs (supabase.storage.from('documents').createSignedUrl())
- Customer-specific authorization on server
- Never expose another customer's document URLs
- Document metadata in project_media or new documents table
```

### 7.5 Support System

```
- Request creation form (customer-facing)
- Request status tracking (open, in-progress, resolved, closed)
- Replies (admin → customer, stored with request)
- Attachments (secure, customer-owned)
- Interaction history (all replies, timestamps, admin names)
```

### 7.6 Customer Notifications

```
- In-app notifications (recipient_id = customer's profile.id)
- Email (if consented and email provided)
- WhatsApp (if consented and WhatsApp number provided)
- Triggered by: new support request, document ready, booking confirmation, site visit confirmation
```

---

## 8. Intelligence Layer Architecture

### 8.1 Automation Engine

| Component | Description | Trigger | Action |
|-----------|-------------|---------|--------|
| `run_operational_automation()` | Main worker function | Manual call or cron | Processes pending notification jobs, runs SLA checks, generates daily/weekly summaries |
| `process_notification_jobs()` | Job processor | Scheduled (cron every minute) | Delivers pending jobs to notification preferences (in-app, email, WhatsApp) |
| `queue_admin_event()` | Queue enqueuer | From triggers, automation, manual calls | Creates notification_jobs for admin in-app notifications |

### 8.2 SLA Enforcement

```
For each admin profile:
  SLA hours (default 24, configurable 1-720)
  For each enquiry assigned to this admin:
    IF created_at < now() - SLA hours
      AND status IN ('NEW', 'IN_REVIEW', 'CONTACTED')
      AND assigned_to = this admin
    THEN queue_admin_event('uncontacted:'||enquiry_id, ...)
```

### 8.3 Daily/Weekly Summary Logic

```
Daily (at summary_hour):
  IF pref.daily THEN
    summary = format(
      '%s new enquiries; %s pending follow-ups; %s overdue.',
      count(enquiries created last 24h),
      count(followups status=PENDING),
      count(followups due_at < now())
    )
    queue_admin_event('daily:'||date||', 'DAILY_SUMMARY', 'Daily activity', summary, '/admin/dashboard', admin.id)

Weekly:
  IF pref.weekly THEN
    summary = format(
      '%s enquiries in 7 days; %s completed follow-ups; %s publication events.',
      count(enquiries created last 7d),
      count(followups status=COMPLETED AND updated_at>last_7d),
      count(activity_logs action=PROJECT_PUBLISHED AND created_at>last_7d)
    )
    queue_admin_event('weekly:'||week_start, 'WEEKLY_SUMMARY', 'Weekly activity', summary, '/admin/analytics', admin.id)
```

### 8.4 Idempotency

```
- queue_admin_event INSERT INTO notification_jobs ON CONFLICT DO NOTHING
- process_notification_jobs tracks attempts per job
- automation_runs records delivered/failed counts per execution
- All functions designed for safe retry
- No uncontrolled message loops
```

---

## 9. Testing Architecture

### 9.1 Test Organization

```
tests/
├── schema-integration.test.mjs        → 94 tests (DB schema, RLS, functions)
├── operations-hardening.test.mjs      → 2 tests (privileges, definer search_path, anon flow)
├── admin-auth.test.mjs                → 24 tests (admin auth, RLS)
├── admin-login.test.mjs               → Login flow tests
├── admin-projects-api.test.mjs        → 3 tests (projects API)
├── content-validation.test.mjs        → Content correctness
├── enquiry.test.mjs                   → Enquiry form validation
├── project-validation.test.mjs        → Project CRUD validation
├── schema-invariants.test.mjs         → Invariant checks
├── seo.test.mjs                       → SEO metadata tests
└── supabase-env.test.mjs              → Environment validation
```

### 9.2 Test Coverage Areas

| Area | Test Suites | Status |
|------|-------------|--------|
| Database schema correctness | schema-integration, schema-invariants | ✅ Pass |
| RLS policies | admin-auth, schema-invariants | ✅ Pass |
| Function privileges | operations-hardening | ✅ Pass |
| Admin authorization | admin-auth, admin-login | ✅ Pass |
| Public enquiry flow | enquiry, operations-hardening | ✅ Pass |
| Project CRUD | project-validation, admin-projects-api | ✅ Pass |
| Schema source correctness | schema-invariants | ✅ Pass |
| SEO metadata | seo | ✅ Pass |
| Environment validation | supabase-env | ✅ Pass |

### 9.3 Negative Test Cases

| Scenario | Expected | Test Coverage |
|----------|----------|---------------|
| Anonymous access to admin tables | RLS denies (0 rows) | ✅ ✅ |
| Non-admin access to admin tables | is_admin() blocks | ✅ ✅ |
| Cross-customer document access | RLS filters by recipient_id | ❌ Not tested |
| Invalid enquiry fields | "Invalid enquiry fields" error | ✅ ✅ |
| Rate limit exceeded | "Too many enquiries" error | ✅ ✅ |
| Duplicate phone on customer insert | UNIQUE constraint violation | ✅ ✅ |
| Duplicate slug on project insert | UNIQUE constraint violation | ✅ ✅ |
| Published project archival | Constraint blocks (archived_at IS NULL OR is_published=false) | ✅ ✅ |
| Function call without privileges | permission denied | ✅ ✅ |
| Expired session | Redirect to login | ✅ ✅ |

---

## 10. Deployment Architecture

### 10.1 Environment Stages

| Stage | Project Ref | Purpose | Status |
|-------|-------------|---------|--------|
| Development | local | Local dev server, Docker not running | EXISTS_AND_WORKS |
| Staging | tgwqzfadgtuwrrfexeyo | Hosted Supabase project, all 8 migrations | EXISTS_AND_WORKS |
| Production | svknmiwoqpoaeebwtngg | Live project, never touched | NOT_LINKED |
| Migration 008 | LOCAL ONLY | Not applied remotely | 001-007 applied remotely |

### 10.2 CI/CD Pipeline

| Step | Command | Status |
|------|---------|--------|
| Type check | `npm run typecheck` | ✅ Pass |
| Lint | `npm run lint` | ✅ Pass |
| Build | `npm run build` | ✅ Pass |
| Foundation tests | `npm run test:foundation` | ✅ 151 pass, 18 skipped, 0 fail |
| Schema integration | `node --import ./scripts/local-doh-resolver.mjs --env-file=.env.test.local --experimental-strip-types --test tests/*.test.mjs` | ✅ 168/169 pass |
| Supabase check | `node --env-file=.env.local --experimental-strip-types scripts/check-supabase.mjs` | ❓ Not run |

### 10.3 Production Prerequisites

| Item | Action Required | Status |
|------|-----------------|--------|
| Link CLI to production | `supabase link --project-ref svknmiwoqpoaeebwtngg` | NOT_DONE |
| Verify production backup/PITR | Dashboard → Project Settings → Backups | NOT_DONE |
| Review migration 008 for production | Line-by-line review complete | ✅ Done |
| Test in staging first | Apply migration 008 to staging, verify | ✅ Done on staging |
| Approve production changes | Explicit approval needed | PENDING |
| Enable cron (optional) | Review enable-cron.sql, test in staging | NOT_DONE |
| Deploy application | `npm run build` → deploy platform | PENDING |

---

## 11. Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Data loss on rollback | Certain (post-use) | High | CSV export before rollback; PITR restore |
| Application breakage from function revocation | Medium | Medium | Test revocation in staging first; revocation safe because SECURITY DEFINER callers |
| Customer portal scope creep | Medium | Medium | Define MVP first; phases after core delivery |
| Email/WhatsApp deliverability | Low | Medium | Use configured provider; test in staging |
| DNS/resolution issues (DoH) | Medium | Medium | Use local-doh-resolver.mjs; document requirement |
| Enum value accumulation | Low | None | Harmless when unused; PostgreSQL limitation |
| Automation runaway loops | Low | High | Idempotency design; test each rule in isolation |

---

## 12. Success Criteria

### 11.1 Public Website

- [ ] Premium architectural editorial design feel
- [ ] Mobile-first responsive behaviour
- [ ] Accessible navigation (keyboard, screen reader)
- [ ] No broken layouts at any viewport
- [ ] All pages load with SEO metadata and Open Graph
- [ ] Image optimization and reduced-motion support
- [ ] Search and filters on projects
- [ ] Complete project detail page (when assets available)

### 11.2 Admin Platform

- [ ] All CRUD operations functional
- [ ] Search, filters, sorting, pagination on all lists
- [ ] Unsaved-change protection on forms
- [ ] No dead controls (all buttons have functional purpose)
- [ ] No fake metrics (all counts from DB queries)
- [ ] Role-based access (admin/superadmin only)
- [ ] Audit log immutability

### 11.3 Customer Portal

- [ ] Customer authentication flow
- [ ] Customer-specific information only
- [ ] Secure document access (signed URLs)
- [ ] Easy navigation (mobile-first)
- [ ] Support request system
- [ ] In-app and email notifications

### 11.4 Communication and Automation

- [ ] Email provider integrated
- [ ] WhatsApp Business integrated
- [ ] Notification jobs deliver successfully
- [ ] SLA enforcement working
- [ ] Daily/weekly summaries functional
- [ ] Idempotent automation (safe to retry)

### 11.5 Overall

- [ ] All automated tests pass (baseline 168/169, 1 Docker-blocked)
- [ ] TypeScript strict mode: no errors
- [ ] Lint: no errors
- [ ] Production build: successful
- [ ] Security audit: no critical findings
- [ ] Browser compatibility: Chrome, Firefox, Safari, Edge
- [ ] Mobile compatibility: iOS, Android

---

## 13. Roadmap Integration

```
Phase 0: Audit & architecture deliverables ✅ (this document)
Phase 1: Public Website Excellence (P0)
  → Search/filters/sort/pagination on projects
  → Complete project detail
  → SEO and accessibility improvements

Phase 2: Admin Platform Completion (P0/P1)
  → Customer management UI
  → Site visit management UI
  → Media library
  → Sales pipeline UI

Phase 3: Communication & Automation (P1)
  → Email provider integration
  → WhatsApp Business integration
  → Webhook handlers
  → Configurable automation rules

Phase 4: Customer Portal (P1/P2)
  → Customer authentication
  → Customer dashboard
  → Project view
  → Document access
  → Support system

Phase 5: Advanced Differentiators (P2/P3)
  → AI property concierge
  → Interactive property experiences
  → Advanced analytics

Phase 6: QA & Release (P0 throughout)
  → Browser tests
  → E2E journeys
  → Performance testing
  → Accessibility audit
  → Production deployment
```

---

## 14. Architecture Decision Rationale

### 11.1 RLS-First Security Model

**Why:** Database-layer enforcement cannot be bypassed by client-side code. Even if a browser client omits RLS filters, PostgreSQL still enforces them. This is critical for a multi-tenant real-estate platform where admin/CRM data must be strictly isolated.

**Decision:** RLS enabled on all 24 tables. All admin policies use `public.is_admin()` SECURITY DEFINER with fixed `search_path = public, pg_temp`. anon gets SELECT on published content only. authenticated gets full access but RLS policies gate it behind is_admin(). service_role gets explicit grants but still depends on BYPASSRLS.

### 11.2 Fixed Search Path in SECURITY DEFINER Functions

**Why:** SECURITY DEFINER functions execute with the privileges of their owner (postgres), not the caller. If search_path is uncontrolled, a malicious caller could set search_path to a schema containing malicious objects. The `SET search_path = public, pg_temp` pin prevents this attack vector.

**Decision:** All 6 operational functions (is_admin, protect_enquiry_submission, queue_admin_event, record_operational_change, process_notification_jobs, run_operational_automation) use `SET search_path = public, pg_temp`. This is verified and enforced in migration 002 and migration 008.

### 11.3 Enquiry Consent and Validation at Two Layers

**Why:** DB-level CHECK constraint (consent = true) ensures data integrity at storage level. RLS policy WITH CHECK (consent=true AND status='NEW' AND priority='NORMAL' AND assigned_to IS NULL AND source='WEBSITE') ensures application-level validation even if someone inserts directly via Supabase dashboard or API.

**Decision:** Two-layer enforcement:
1. Table-level CHECK (migration 004): `consent BOOLEAN NOT NULL CHECK (consent = true)`
2. RLS INSERT policy (migration 008): `WITH CHECK(consent=true AND status::text='NEW' AND priority='NORMAL' AND assigned_to IS NULL AND source='WEBSITE')`
3. Trigger `validate_public_enquiry()` adds field validation and rate limiting

### 11.4 Enquiry Rate Limiting (Persistent Per Contact)

**Why:** Single-session rate limiting (5 per 15 min) is common but insufficient. Persistent per-contact throttling via `enquiry_rate_windows` table covers direct database inserts, API bypass, and repeat submissions from the same email/phone across sessions.

**Decision:** Rate limiting uses MD5-hashed email and phone as bucket keys. Persists across sessions. 5 attempts per 15 minutes per contact. 6th attempt raises exception "Too many enquiries for this contact. Try again later."

### 11.5 Operational Tables Private by Default

**Why:** Supabase default privileges grant ALL on new tables to anon/authenticated/service_role. To achieve least privilege, must explicitly REVOKE ALL and GRANT only what's needed. This pattern is established in migration 008.

**Decision:** Migration 008 REVOKEs ALL from PUBLIC, anon, authenticated on all 9 new operational tables, then GRANTs only to service_role. RLS policies are set separately (not changed by the REVOKE/GRANT block). This ensures operational data is private unless explicitly granted.

### 11.6 Append-Only Audit Logs

**Why:** Audit logs must be immutable for compliance and security. Once written, they should never be modified or deleted. This prevents tampering and ensures historical integrity.

**Decision:** `activity_logs` table has RLS policies for SELECT and INSERT only. No UPDATE or DELETE policies exist. With RLS enabled and no permissive policy for those operations, UPDATE and DELETE are denied for all roles including authenticated admins. The table is append-only by design.

### 11.7 service_role BYPASSRLS Awareness

**Why:** Supabase's service_role has BYPASSRLS attribute, meaning it bypasses Row Level Security. This is necessary for certain operations (e.g., admin CRUD, worker functions) but must be handled carefully. All service_role grants are explicit and documented.

**Decision:** service_role is granted explicit SELECT, INSERT, UPDATE, DELETE on operational tables (migration 008). All admin UI runs through the server-side SSR client with service_role key, which is the only place BYPASSRLS is expected. Client-side never uses service_role credentials.

### 11.8 Migration 008: Local-Only Strategy

**Why:** Migration 008 introduces the entire operational platform (9 new tables, 8 new functions, columns, triggers, constraints, RLS policies). Applying it remotely requires linking the CLI and verified staging-first approach. The decision was made to keep it local-only initially, with staged rollout.

**Decision:** Migration 008 applied locally (test project). Verified on staging via `supabase db push` linked to staging project. Not applied to production. Production decision pending explicit approval.

### 11.9 Two-Stage Enquiry Insert (Public Form → DB → Policy → Trigger)

**Why:** The public enquiry form must validate at multiple stages: browser validation, server-side RLS policy, DB-level CHECK constraint, and trigger-level field validation + rate limiting. This multi-stage approach provides defense-in-depth.

**Decision:** Form submission flow:
1. Client-side validation (TypeScript/Zod)
2. Server-side RLS INSERT policy (WITH CHECK)
3. DB-level CHECK constraint (consent = true)
4. Trigger `validate_public_enquiry()` (field validation + rate limit + project acceptance)

This ensures that even if any one layer is bypassed, the others remain as guardrails.

---

## 15. Architecture Summary Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    VIRUKSHAM ESTATES PLATFORM                       │
├─────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────────────┐  ┌──────────────────────┐ │
│  │  PUBLIC      │  │   ADMIN DASHBOARD   │  │  CUSTOMER PORTAL    │ │
│  │  WEBSITE     │  │   (/admin/*)        │  │   (/portal/*)       │ │
│  │  (Browser)   │  │  ✅ Exists (partial)│  │  ❌ Not implemented  │ │
│  └──────▲───────┘  └──────▲──────────────┘  └──────▲──────────────┘ │
│          │                  │                   │             │
│  ┌──────┴───────┐  ┌──────┴───────┐  ┌──────┴───────────────────┘ │
│  │ SUPABASE     │  │              │                              │
│  │ PLATFORM     │  │              │                              │
│  │ (PostgreSQL) │  │              │                              │
│  └──────▲───────┘  └──────▲───────┘  ┌──────────────────────┘ │
│          │                  │          │                      │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │  CORE DATA LAYER (PostgreSQL + RLS + Auth + Storage)            │ │
│  │  24 tables, 8 migrations, security-hardened functions           │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │  INTELLIGENCE, COMMUNICATION & AUTOMATION LAYER                │ │
│  │  notification_jobs, automation_runs, queue_admin_event,           │ │
│  │  process_notification_jobs, run_operational_automation            │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 16. Document Control

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 0.1 | 2026-12-22 | Buffy (Product Architect) | Initial Phase 0 architecture document |
| 0.2 | — | — | — |
| 0.3 | — | — | — |

**Next review:** After Phase 1 implementation review, or when production approval granted.

---

**Architecture document complete. No implementation changes made.**