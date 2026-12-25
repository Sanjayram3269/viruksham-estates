# Phase 2 Admin Audit

**Date:** December 22, 2026
**Branch:** feature/editorial-luxury-redesign-v2

---

## Module Classification

| Module | Classification | Notes |
|--------|---------------|-------|
| Dashboard | 2 — Implemented but incomplete | Basic counts, operational overview. Missing follow-ups due, site visits, recent activities display. |
| Projects | 1 — Complete and verified | Listing, search, filter, CRUD, media editor, preview. |
| Journal CMS | 1 — Complete and verified | Create/edit/delete, draft/publish, approval gate. |
| Content CMS | 1 — Complete and verified | Team, testimonials, timeline, construction services. |
| Enquiries | 2 — Implemented but incomplete | Listing, status update. Missing notes, activity history, assignment UI, search/filter. |
| Follow-ups | 2 — Implemented but incomplete | Basic listing. Missing task creation, reminders, due dates. |
| Notifications | 1 — Complete and verified | List, read/unread, mark all read. |
| Analytics | 3 — UI-only or mocked | Charts present but data may be limited. |
| Settings | 2 — Implemented but incomplete | Profile, business settings. Missing user management, role-based permissions UI. |
| Media Library | 5 — Not implemented | No centralized media management. Media is per-project. |
| Customers | 5 — Not implemented | No dedicated customer CRM. Customers table exists but no admin UI. |
| Site Visits | 5 — Not implemented | No admin UI for site visits. |
| Sales Pipeline | 5 — Not implemented | No admin UI for sales. |

---

## Existing Routes

### Admin Routes (15 files)
- `/admin/login` — Login page
- `/admin/(protected)/layout` — Protected shell with sidebar nav
- `/admin/(protected)/dashboard` — Dashboard
- `/admin/(protected)/projects` — Project listing
- `/admin/(protected)/projects/new` — Create project
- `/admin/(protected)/projects/[id]/edit` — Edit project + media editor
- `/admin/(protected)/projects/[id]/preview` — Preview project
- `/admin/(protected)/journal` — Journal CMS
- `/admin/(protected)/content` — Content CMS
- `/admin/(protected)/enquiries` — Enquiry inbox
- `/admin/(protected)/followups` — Follow-ups
- `/admin/(protected)/notifications` — Notifications
- `/admin/(protected)/analytics` — Analytics
- `/admin/(protected)/settings` — Settings

### API Routes (8 files)
- `/api/admin/projects` — GET, POST, PUT, DELETE
- `/api/admin/projects/actions` — Project actions (archive/restore)
- `/api/admin/projects/media` — Project media
- `/api/admin/content` — GET, POST, DELETE
- `/api/admin/enquiries` — GET, PATCH
- `/api/admin/journal` — GET, POST, DELETE
- `/api/admin/operations` — Operational automation
- `/api/enquiries` — Public enquiry submission

---

## Key Findings

1. **Project CMS is complete** — listing, search, filter, create, edit, delete, media editor, preview, archive/restore.
2. **Content CMS is complete** — team, testimonials, timeline, construction services with draft/publish.
3. **Journal CMS is complete** — create, edit, delete, draft/publish with approval gate.
4. **Enquiry CRM is basic** — listing and status update only. Missing notes, activity, assignment UI, search/filter.
5. **No media library** — media is managed per-project only.
6. **No customer CRM** — customers table exists but no admin UI.
7. **No site visits or sales pipeline UI** — tables exist but no admin pages.
8. **Analytics is UI-only** — charts present but limited data.
9. **Settings is basic** — profile and business settings only.

---

## Implementation Plan

### Phase 2A — Executive Dashboard
Improve dashboard with: total published projects, total enquiries, new/pending enquiries, follow-ups due, recent activities, project status overview, quick actions. All from real data.

### Phase 2B — Project Management
Already complete. Minor polish only.

### Phase 2C — Content Management
Already complete. Minor polish only.

### Phase 2D — Media Library
Build new `/admin/media` route with upload, preview, search, metadata, reuse, validation, secure storage.

### Phase 2E — Customer and Enquiry Management
Improve enquiry inbox with search, filters, notes, activity history, assignment, customer records.

### Phase 2F — Administration and Settings
Add user management, role-based permissions, audit history, notification preferences.

### Phase 2G — Consolidated QA
Typecheck, lint, tests, build, browser verification.

---

## Constraints

- No production migration, linking, cron, deployment, commit, push.
- Preserve existing RLS and auth model.
- No schema changes without explicit justification.
- Preserve all pre-existing modified and untracked files.
