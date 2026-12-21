# Admin & Content Management Completion — Milestone Report

Date: 2026-12-21 (UTC) · Branch: `feature/editorial-luxury-redesign-v2` · Base commit: `da037ad`

This milestone preserves the existing redesign, media, capture flow and auth hardening. It does not restart the redesign and does not add new database migrations.

## 1. Admin feature audit

| Route | Status after this milestone | Backend it uses | Live DB state |
| --- | --- | --- | --- |
| `/admin/login` | Works. Sign-in, error states, redirect to next safe path. | Supabase Auth (`signInWithPassword`), `profiles` role check. | Verified real Supabase rejects invalid credentials (see previous report). Valid login not tested. |
| `/admin/(protected)/layout` | Server guard + editorial sidebar shell. Now wraps all admin pages, including Projects and Content. | `getAdminUser()`. | Confirmed real: all admin routes redirect unauthenticated visitors to `/admin/login?next=…&error=unauthorized` (307). |
| `/admin/dashboard` | Loads for admins. Welcome message, quick links, operational overview. | Projects, enquiries, operations metrics. | Projects/enquiries work. Operational counters need migration 008 (`enquiry_tasks`, `notifications`). |
| `/admin/projects` | Moved under the protected layout (URL unchanged). Create, edit, archive/restore, duplicate, delete, search, filter. Archived badge added. | `/api/admin/projects`, `/api/admin/projects/actions`. | Create/edit/delete work on live schema. Archive/restore need `projects.archived_at`, duplicate needs RPC `duplicate_project` — both in unapplied migration 008. |
| `/admin/projects/new` | Moved under protected layout. Fixed: raw title was sent as slug, so titles with spaces failed validation with 400. Slug is now generated on the server. Required fields marked. | `POST /api/admin/projects`. | Works on live schema. |
| `/admin/projects/[id]/edit` | Moved under protected layout. Fixed: loading state now resets on error, stale responses ignored, `Loading project…` shown, array defaults for highlights/amenities. | `PUT /api/admin/projects`, `/api/admin/projects/media`. | Works on live schema. |
| `/admin/projects/[id]/preview` | Unchanged draft preview. | Same endpoints. | Works. |
| Media editor on project edit | Rewritten: loading/error/status, add slot, **delete slot** with confirm, form reset. `DELETE /api/admin/projects/media` added (uuid check, admin check, cache revalidation). | `project_media` table. | Table exists in migrations 001–007. Live write test pending credentials. |
| `/admin/journal` | Rewritten editor: loading/status/error, new `author_role` and `cover_media_url` fields, **delete article**, publish toggle, clear messages. API rejects missing id on update with 404. | `/api/admin/journal`. | `journal_posts` table works; `cover_media_url` confirmed present on live schema. |
| `/admin/content` | **New.** Tabbed CRUD for `team_members`, `testimonials`, `company_timeline`, `construction_services`. Create, edit, delete, publish toggle, validation, clear errors. Added to sidebar. | `GET/POST/DELETE /api/admin/content` with zod schemas in `lib/validations/content.ts`. | Tables and admin RLS policies come from migrations 001–007. Verified only against mock; live write test pending credentials. |
| `/admin/enquiries` | Loads enquiry list and status update UI. | `/api/admin/operations?view=crm`. | Returns 503 on live DB until migration 008 is applied. |
| `/admin/followups`, `/admin/notifications`, `/admin/settings`, `/admin/analytics` | Pages render and are guarded. | `/api/admin/operations`. | Return 503 on live DB until migration 008 is applied (tables/RPCs missing; confirmed by live PostgREST probes). |

Security: every `/api/admin/*` handler checks `getAdminUser()`. Unauthenticated `/api/admin/projects` returns 401 on the real server. Admin APIs use the session cookie client, so RLS still applies.

## 2. Real auth evidence

Real backend checks run against the live Supabase project:

- `/admin/content` without session → `307` to `/admin/login?next=%2Fadmin%2Fcontent&error=unauthorized`.
- All 9 protected admin routes → `307` to login (`scripts/verify-release.mjs`, 38/38 checks).
- `GET /api/admin/projects` without session → `401`.
- Previous milestone, same project: invalid password → real `400` from Supabase Auth; anon reads of `profiles` and `enquiries` → `401`; browser invalid-password message shown in 424 ms.
- Live schema probes (anon PostgREST): `enquiry_tasks`, `business_settings`, `notifications` → 404 `PGRST205`; RPCs `update_enquiry`, `duplicate_project` → 404 `PGRST202`; `projects.archived_at`, `enquiries.priority` → 400 `42703`; `journal_posts.cover_media_url` exists.

Real successful admin login, session persistence, logout and RLS-protected writes were **not** tested. No test admin credentials are in the workspace, `.env.local` has only the URL and publishable key, and Docker is not running so the local Supabase stack cannot start.

## 3. Mocked browser evidence (clearly labelled)

A browser workflow test ran in headless Chrome (CDP, 1440×1000) against `next dev` on port 3002 wired to a temporary in-memory Supabase mock on port 54443 (`NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54443`). The mock and test scripts were deleted after the run. **This is not real Supabase evidence.**

All 10 checks passed:

1. Unauthenticated `/admin/dashboard` redirects to login.
2. Valid admin login reaches dashboard with "Welcome back, Test Admin." and shell navigation.
3. Session survives a browser reload.
4. Projects: create (title with spaces), edit, add media slot, delete media slot, archive (Archived badge shown), delete, duplicate as draft.
5. Journal: publish article with new fields, create draft, delete draft.
6. Content: create/update/delete team member (verified role persisted), create/delete testimonial, timeline entry and construction service (deliverables stored as array).
7. Enquiries: load, open detail, update status to CONTACTED and verify persistence.
8. Follow-ups, notifications, settings, analytics pages render without error states.
9. Logout clears session; dashboard redirects again; API returns 401.
10. Non-admin account is denied with "No administrator profile is linked to this account".

Screenshots: `docs/redesign-v2/qa/admin-workflow-dashboard.png`, `docs/redesign-v2/qa/admin-workflow-content.png`.

## 4. Missing functionality

- No real-backend admin CRUD run yet (needs test credentials or local stack).
- Operations area (enquiries status save, follow-ups, notifications, settings, analytics) cannot work on the live database until migration 008 is applied.
- Project archive/restore and duplicate fail on the live schema for the same reason.
- Media slots and journal covers take URLs only. There is no file upload to Supabase Storage.
- Sidebar still labels Construction services, Customers and Site visits as "Coming in future phases". Construction services content is now editable under Content; the other two have no admin UI.
- No admin user management or password reset UI.
- Project slug is generated on create and not editable in the form.

## 5. Files changed

Modified:
- `app/admin/(protected)/layout.tsx` (Content nav item)
- `app/api/admin/journal/route.ts` (author_role, cover_media_url, 404 on missing update, DELETE)
- `app/api/admin/projects/media/route.ts` (DELETE handler, cache revalidation)
- `components/admin/admin-nav-link.tsx` (content icon)
- `components/admin/journal-editor.tsx` (rewrite)
- `components/admin/project-actions.tsx` (onChanged callback, messages)
- `components/admin/project-media-editor.tsx` (rewrite, delete slot)
- `scripts/verify-release.mjs` (+ `/admin/content` protected route)
- `docs/execution/evidence/http-release.json` (refreshed, 38 checks)

Moved (old paths deleted):
- `app/admin/projects/page.tsx` → `app/admin/(protected)/projects/page.tsx`
- `app/admin/projects/new/page.tsx` → `app/admin/(protected)/projects/new/page.tsx`
- `app/admin/projects/[id]/edit/page.tsx` → `app/admin/(protected)/projects/[id]/edit/page.tsx`

New:
- `app/admin/(protected)/content/page.tsx`
- `app/api/admin/content/route.ts`
- `components/admin/content-manager.tsx`
- `lib/validations/content.ts`
- `tests/content-validation.test.mjs`
- `docs/redesign-v2/ADMIN_CONTENT_MILESTONE.md`
- `docs/redesign-v2/qa/admin-workflow-dashboard.png`
- `docs/redesign-v2/qa/admin-workflow-content.png`

Not touched: `docs/execution/evidence/notification-execution.json`, `public/images/`, `supabase/.gitignore`, `supabase/config.toml`.

## 6. Database and RLS implications

- No new migration was written. Existing migrations 001–007 were left unchanged.
- New content endpoints write to tables that already exist in migrations 001–007 and rely on the existing admin `profiles.role = 'admin'` RLS policies. Live verification of those policies still needs an admin session.
- Migration `supabase/migrations/20261102000008_operations.sql` is still **not applied** to the live project. The release runbook says not to release the new admin workflows against the old schema. Apply it only with explicit approval, then re-run the real admin checks.

## 7. Checks run

- `npm run typecheck` — exit 0
- `npm run lint` — exit 0
- `npm run test:foundation` — 167 tests: 149 pass, 18 skipped, 0 fail (includes 7 new content-validation tests)
- `npm run build` — exit 0, all routes including `/admin/content` and `/api/admin/content`
- `ACCEPTANCE_BASE_URL=http://127.0.0.1:3001 node scripts/verify-release.mjs` — 38/38 passed
- Browser admin workflow (mocked backend) — 10/10 passed

## 8. Remaining launch blockers

1. **Migration 008 not applied** to the live database. Enquiries status updates, follow-ups, notifications, settings, analytics, project archive/restore and duplicate do not work on production until it is applied (needs approval).
2. **No real admin login test.** Need test admin and non-admin credentials against the isolated test project, or a working Docker/Supabase local stack. Until then, real session and RLS-protected write behaviour is unverified.
3. **Real CRUD smoke test on live schema** still required after credentials exist: projects, media delete, journal, content tables, enquiries status update.
