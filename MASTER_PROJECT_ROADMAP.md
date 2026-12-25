# MASTER PROJECT ROADMAP

**Project:** Viruksham Estates\
**Last updated:** December 24, 2026\
**Current phase:** Phase 0–5 closed for the local environment; Phase 6 ready to begin locally. Hosted staging gate still open.

---

## Original eight-phase roadmap

### Phase 0 — Foundation
**Status: COMPLETE**

- Next.js 16 App Router, TypeScript, Tailwind CSS
- Supabase client configuration (server, browser, admin, public)
- Shared UI components (Container, Section, Button, etc.)
- Design tokens and brand identity
- Layouts (site and admin)
- SEO metadata and sitemap

### Phase 1 — Database architecture
**Status: COMPLETE (design level)**

- 26 migrations (001-026) defining full schema
- 15 core tables: profiles, projects, project_media, project_units, journal_posts, company_timeline, team_members, testimonials, enquiries, customers, site_visits, sales, followups, activity_logs
- Operational tables: consent_records, notifications, notification_preferences, notification_jobs, enquiry_notes, enquiry_tasks, business_settings, automation_runs, notification_attempts, enquiry_rate_windows
- RLS enabled on all tables
- Foreign keys, constraints, indexes
- SECURITY DEFINER functions with fixed search_path

### Phase 2 — Authentication and admin
**Status: COMPLETE (local verification passed; hosted staging pending)**

- Admin login via Supabase Auth + profile role check
- Protected admin routes via `getAdminUser()`
- Role-based access (admin, superadmin)
- Session persistence and timeout handling
- Admin authorization via `is_admin()` function

**Remaining:** Hosted staging verification and full browser click-through.

### Phase 3 — Public website
**Status: COMPLETE (local); client content assets pending**

- Homepage with all sections
- Projects listing and detail pages (DB-connected)
- About page (static, needs content)
- Journal listing and detail (DB-connected, empty if no posts)
- Contact/enquiry form (DB-connected, validated)
- Navigation and footer
- Responsive layouts

**Remaining:** Client assets (photos, descriptions, testimonials). Journal content creation.

### Phase 4 — Staging and backend integration
**Status: COMPLETE (local verification passed); hosted staging blocked**

- Supabase local stack verified; migrations 001–026 applied locally
- Enquiry submission, consent, notifications, webhooks and automation verified locally
- Admin dashboard, project CRUD and journal CRUD connected and functional
- Hosted staging: migrations unverified; CLI connection blocked by missing DB host DNS/pooler URL
- Real Resend/WhatsApp delivery: blocked (no provider credentials)

**Remaining:** Clear the hosted staging gate with a pooler connection, backup and approval. Test real provider delivery.

### Phase 5 — Customer portal
**Status: COMPLETE (local verification passed); hosted staging blocked**

- Registration (server-side RPC, service-role only)
- Login and session persistence
- Customer profile, enquiry history, site visits
- Consent management with withdrawal
- Notification and preferences RLS
- Customer data isolation via `profile_id = auth.uid()`

**Security corrections completed:**
- `auth.uid()` instead of `current_setting('auth.uid')`
- Admin authorization in consent withdrawal
- Service-role client for registration RPC
- Customer RLS for notifications and preferences

**Remaining:** Apply and verify migrations on hosted staging with approval. Real provider delivery tests.

### Phase 6 — AI, automation and business intelligence
**Status: READY TO BEGIN LOCALLY (plan only; no Phase 6 code started)**

- AI lead scoring, classification, summaries
- CRM automation (follow-up reminders, alerts)
- Business intelligence dashboards
- AI business insights

**Note:** Basic automation exists (follow-up reminders, SLA alerts, notification worker). Advanced AI features deferred to post-demo.

### Phase 7 — Production readiness
**Status: NOT STARTED**

- Production environment variables
- Domain and SSL configuration
- Hosting setup
- Monitoring and error tracking
- Final regression tests
- Deployment and handover documentation

---

## Phase 4 implementation sequence

### P0 — Client demo blockers (must fix first)
1. Application stability (typecheck, build, tests)
2. Public website (homepage, projects, journal, contact)
3. Admin login and protected routes
4. Project management (CRUD, media, publish)
5. Enquiry submission and admin inbox
6. CRM persistence (enquiries → customers → follow-ups)

### P1 — Important client workflows
1. Customer registration and login
2. Customer dashboard
3. Site visit management
4. Follow-up management
5. Journal publishing
6. Responsive design
7. Owner and company branding
8. Final workflow testing

### P2 — Post-demo roadmap
1. Advanced AI lead scoring
2. AI business insights
3. Advanced analytics
4. Extended automation
5. Production hardening
6. Long-term monitoring

---

## Critical dependencies

| Dependency | Status | Impact |
|-----------|--------|--------|
| Supabase staging project | Connected (URL in .env.local) | All backend features |
| Supabase CLI TLS | Broken | Cannot verify migration state |
| Client assets (photos, descriptions) | Missing | About page, project detail, testimonials |
| `SUPABASE_SERVICE_ROLE_KEY` | Not set | Registration API non-functional |
| Owner photographs | Not provided | About page, founder story |
| Testimonials content | Not provided | Credibility section |
| Journal content | Not created | Journal page empty |

---

## Document index

| Document | Purpose |
|----------|---------|
| `MASTER_PROJECT_ROADMAP.md` | This file — overall roadmap |
| `IMPLEMENTATION_STATUS.md` | Feature-by-feature status tracker |
| `PHASE4_BACKEND_AUDIT.md` | Phase 4 backend audit findings |
| `DATABASE_INTEGRATION_STATUS.md` | Database and migration status |
| `CLIENT_ASSET_CHECKLIST.md` | Missing client assets |
| `NEXT_IMPLEMENTATION_TASKS.md` | Next implementation sequence |