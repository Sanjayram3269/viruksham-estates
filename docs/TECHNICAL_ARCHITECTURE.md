# Current architecture — 2 November 2026

The current implementation retains Next.js/Supabase and adds:

- Anonymous-only cached public project/journal queries; no static project fallback and no administrator cookies in cached reads. Mutation handlers invalidate the public-content tag immediately.
- An isolated demand-rendered Three.js/OrbitControls scene, replaceable GLB loader, mobile opt-in and keyboard camera controls. No continuous render loop; capped DPR and explicit illustrative labelling.
- Migration 008: enquiry notes/tasks, settings/preferences, persistent notification jobs/inbox/attempt/run tables, transactional audit triggers, administrator status/duplicate RPCs, timezone validation and database submission protection.
- A database automation worker with due/overdue/SLA events, daily/weekly keys, retries/backoff, terminal health alerts and SKIP LOCKED job claiming. pg_cron activation is a separate reviewable SQL script and is not deployed.
- Auth-protected operational API/UI for CRM, tasks, notifications, settings, analytics, journal and project lifecycle/media workflows. The existing hosted schema has not been migrated, so the new operations screens require rollout before authenticated acceptance.
- Configurable canonical/sitemap/social origin through NEXT_PUBLIC_SITE_URL; no production domain is assumed. Reading content renders safe plain-text paragraphs.
- Independent unit tests, a real isolated PGlite PostgreSQL migration/worker test and an opt-in Supabase HTTP integration harness that explicitly blocks absent configuration.

See [implementation evidence](execution/ACCEPTANCE_UPDATE.md) and [rollout/security boundaries](OPERATIONS_RUNBOOK.md). The earlier proposed architecture is retained below for context.

---

# Technical architecture assessment

Current: Next.js App Router + React + TypeScript/Tailwind; public route group and admin route protection through `proxy.ts`/Supabase SSR. Browser uses publishable configuration; server handlers recheck administrator profiles. Supabase migrations define public content, enquiries and CRM tables with RLS. Public projects merge published database data with a static catalogue. Journal detail uses an empty local content array. See [acceptance report](FINAL_ACCEPTANCE_REPORT.md) for verified boundaries.

Proposed 3D: evaluate Three.js with React Three Fiber/Drei; lazy-load an isolated client showcase. Use explicitly illustrative procedural geometry initially; support replaceable approved GLB assets later. Limit camera zoom/rotation; provide reset, pointer/touch support, error boundary and static fallback, reduced-motion mode and demand rendering. Keep navigation and project enquiry independent of WebGL. Centralize motion tokens and use Framer Motion for component transitions; add GSAP ScrollTrigger only for justified scroll sequences.

Proposed notifications: Supabase migration for durable notifications, preferences, outbox/jobs and delivery attempts; server-side event creation and transactional audit writes. A secured Supabase scheduled worker claims due jobs, checks timezone-aware preferences, deduplicates on unique event keys, retries with backoff, records failures and exposes in-app history. Provider delivery is a separate authorized channel with delivery IDs; a browser timer is insufficient. Followups need durable assignee/due/status/history workflows. Implement RLS and isolated runtime tests before launch. This architecture is proposed, not deployed or executed.
