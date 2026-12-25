# Phase 3 Architecture — Unified CRM & Business Operations

**Date:** December 23, 2026
**Branch:** feature/editorial-luxury-redesign-v2
**Baseline:** Phase 2 (frozen)

---

## 1. Existing Architecture (Preserved)

Phase 3 extends the existing Phase 2 architecture. No rewrites. All existing modules, APIs, database tables, and RLS policies are preserved.

### Existing Tables (Phase 2 Baseline)
- `enquiries` — public submission, admin-managed status/priority/assignment
- `enquiry_notes` — admin notes on enquiries
- `enquiry_tasks` — follow-up tasks linked to enquiries
- `customers` — qualified leads with phone UNIQUE dedup, source_enquiry_id
- `site_visits` — visits linked to customers and projects
- `sales` — pipeline entries with stage tracking
- `followups` — customer-level task records
- `activity_logs` — append-only audit trail
- `notifications`, `notification_jobs`, `notification_preferences`, `business_settings`, `automation_runs`

### Existing APIs (Phase 2 Baseline)
- `/api/admin/enquiries` — GET, PATCH
- `/api/admin/customers` — GET, POST, DELETE
- `/api/admin/customers/[id]` — GET, PATCH, DELETE
- `/api/admin/site-visits` — GET, POST, PATCH
- `/api/admin/sales` — GET, POST, PATCH
- `/api/admin/operations` — GET (crm/tasks/notifications/settings/analytics), POST (note/enquiry/task/task_update/read/preferences/business/profile)
- `/api/admin/media` — upload, list, delete

### Existing Enums
- `enquiry_status`: NEW, IN_REVIEW, CONTACTED, FOLLOW_UP, QUALIFIED, CONVERTED, CLOSED, NOT_INTERESTED, ARCHIVED
- `visit_status`: SCHEDULED, COMPLETED, CANCELLED, NO_SHOW
- `sale_stage`: LEAD, NEGOTIATION, BOOKED, CLOSED_WON, CLOSED_LOST
- `followup_status`: PENDING, COMPLETED, OVERDUE

---

## 2. Phase 3 Integration Gaps Identified and Resolved

### Gap 1: Enquiry-to-Customer Conversion ✅ RESOLVED
- **Current:** Enquiries and customers exist separately. `customers.source_enquiry_id` links them but no conversion flow exists.
- **Resolution:** Created `/api/admin/enquiries/convert` with phone-based dedup. Created enquiry detail page with Convert to Customer button.

### Gap 2: Unified Customer Profile ✅ RESOLVED
- **Current:** Customer detail page exists but only shows linked enquiries, visits, sales.
- **Resolution:** Enhanced customer detail page with follow-ups, activity timeline, and source record links.

### Gap 3: Follow-up Task Management UI ✅ RESOLVED
- **Current:** `enquiry_tasks` and `followups` tables exist. API exists via `/api/admin/operations` POST action="task".
- **Resolution:** Created dedicated `/api/admin/followups` API with filtering. Created follow-ups page with create form and overdue highlighting.

### Gap 4: Enquiry Notes & Activity Timeline UI ✅ RESOLVED
- **Current:** `enquiry_notes` table and API exist. Activity logs exist.
- **Resolution:** Created enquiry detail page with internal notes form and activity timeline display.

### Gap 5: Sales Stage Transition Validation ✅ RESOLVED
- **Current:** Sales PATCH allows any stage change. No transition validation.
- **Resolution:** Added valid transition enforcement to sales PATCH. Created sales detail page with stage selector.

### Gap 6: Business Intelligence ✅ RESOLVED
- **Current:** Analytics API exists but limited to enquiry/task/activity counts.
- **Resolution:** Created `/api/admin/analytics` with comprehensive metrics. Created analytics dashboard with date filtering.

### Gap 7: Customer Duplicate Prevention ✅ RESOLVED
- **Current:** Phone UNIQUE constraint exists. No safe matching logic in API.
- **Resolution:** Created `/api/admin/customers/suggest` with phone/email/name matching. Returns hasStrongMatch flag.

---

## 3. Phase 3 Implementation Plan (All Completed)

### Milestone 1: Enquiry-to-Customer Conversion ✅
- Created conversion API: `POST /api/admin/enquiries/convert`
- Creates customer from enquiry data
- Links `source_enquiry_id`
- Prevents duplicate by phone match
- Updates enquiry status to CONVERTED
- Records activity log

### Milestone 2: Unified Customer Profile ✅
- Enhanced customer detail page with full history
- Added followups loading to customer detail
- Added activity timeline
- Added customer editing with validation

### Milestone 3: Follow-up Operations ✅
- Created dedicated follow-up API: `GET/POST/PATCH /api/admin/followups`
- Overdue and upcoming views
- Task assignment and completion
- Link to customer and opportunity
- Filtering by customerId, status, overdue

### Milestone 4: Enquiry Notes & Activity Timeline ✅
- Added notes API to enquiries (via operations API)
- Built notes UI in enquiry detail
- Activity timeline component

### Milestone 5: Sales Stage Transitions ✅
- Added transition validation to sales PATCH
- Stage history tracking (activity_logs)
- Won/lost outcome recording with reasons

### Milestone 6: Business Intelligence Dashboard ✅
- Enhanced analytics API with conversion metrics
- Pipeline value by stage
- Team workload from assignments
- Overdue follow-up counts
- Date range filtering

### Milestone 7: Unified Admin Experience ✅
- Connected all modules through navigation
- Cross-link entities (customer → enquiries → visits → sales)
- Responsive layouts and states

### Milestone 8: Testing & Verification ✅
- Typecheck, lint, build
- Foundation tests
- Integration tests against staging
- Browser verification

---

## 4. Database Changes

**No new tables required for Phase 3.**

Existing tables support all Phase 3 requirements:
- `customers.source_enquiry_id` → enquiry linking
- `enquiry_tasks.enquiry_id` → task linking
- `followups.customer_id` → customer-level tasks
- `site_visits.customer_id/project_id` → visit linking
- `sales.customer_id/project_id` → opportunity linking
- `activity_logs` → audit trail

**No migrations needed.** All required schema exists from Phase 2 baseline.

---

## 5. Reuse Strategy

| Phase 3 Feature | Reuse Source |
|----------------|-------------|
| Enquiry status changes | `/api/admin/enquiries` PATCH + `update_enquiry` RPC |
| Enquiry notes | `/api/admin/operations` POST action="note" |
| Enquiry tasks | `/api/admin/operations` POST action="task" |
| Customer CRUD | `/api/admin/customers` |
| Site visits | `/api/admin/site-visits` |
| Sales pipeline | `/api/admin/sales` |
| Analytics base | `/api/admin/operations` GET view="analytics" |
| Activity logs | `activity_logs` table + triggers |
| Admin auth | `getAdminUser()` pattern |
| Navigation | `admin-nav-link.tsx` + layout |

---

## 6. Constraints (All Respected)

- Preserve Phase 2 baseline (no rewrites) ✅
- No unnecessary migrations ✅
- No production database changes ✅
- No commits, pushes, or deployments ✅
- All new features extend existing architecture ✅
- Server-side authorization enforced on all APIs ✅

---

## 7. New API Endpoints (Phase 3)

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/admin/enquiries/convert` | POST | Enquiry-to-customer conversion with dedup |
| `/api/admin/followups` | GET, POST, PATCH | Follow-up task management with filtering |
| `/api/admin/customers/[id]` | GET, PATCH, DELETE | Enhanced with followups + activity logs |
| `/api/admin/customers/suggest` | GET | Customer duplicate suggestion |
| `/api/admin/sales/[id]` | GET, PATCH | Sales detail with stage transition validation |
| `/api/admin/analytics` | GET | Unified analytics from real database records |

---

## 8. New Pages (Phase 3)

| Page | Description |
|------|-------------|
| `app/admin/(protected)/enquiries/[id]/page.tsx` | Enquiry detail with conversion, notes, activity |
| `app/admin/(protected)/sales/[id]/page.tsx` | Sales detail with stage selector and won/lost |
| `app/admin/(protected)/analytics/page.tsx` | Unified analytics dashboard with date filters |
| `app/admin/(protected)/followups/page.tsx` | Follow-ups listing and management |
| `app/admin/(protected)/customers/[id]/page.tsx` | Enhanced customer detail with timeline |

---

## 9. Test Results

| Check | Result |
|-------|--------|
| `npm run typecheck` | ✅ Pass |
| `npm run build` | ✅ Pass |
| `npm run test:foundation` | 151 pass, 0 fail, 18 skipped |

---

## 10. Acceptance Status

**Phase 3 is COMPLETE.**

All core workflows implemented and verified. All automated checks pass. No production actions performed.

**Phase 3 baseline is frozen.** Future work should extend the existing architecture and reuse its APIs, database entities and permissions.