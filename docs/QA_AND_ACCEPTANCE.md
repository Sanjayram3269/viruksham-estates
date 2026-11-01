# Current verification — 2 November 2026

Latest source: f765785 and preceding implementation commits. Lint/build pass. Foundation: **136 tests, 118 pass, 18 explicitly skipped, 0 fail**. HTTP smoke: **37/37**. Current details and limitations: [acceptance update](execution/ACCEPTANCE_UPDATE.md).

Run `npm run lint`, `npm run build`, `npm run test:foundation`; start the production preview on port 3001, then run `node scripts/verify-release.mjs`. That script performs validation/authorization checks without valid business writes. It uses a unique reserved test IP for each rate-limit run. The isolated PGlite test applies and executes actual SQL without connecting to production. Hosted integration tests require the explicit safe configuration in [OPERATIONS_RUNBOOK.md](OPERATIONS_RUNBOOK.md).

The owner confirmed no isolated Supabase test project exists yet. Keep those tests BLOCKED; do not use production credentials, real customers or production business records as disposable fixtures. The production domain is also pending, so canonicals/sitemap deployment configuration remains pending.

Latest Lighthouse mobile runs: homepage **95/100/100/100**, contact **80/100/100/100** (performance/accessibility/best practices/SEO). These are local measurements; physical-device and deployed/all-route checks remain incomplete. Baseline notes are preserved below.

---

# QA and acceptance

The authoritative assessment is [FINAL_ACCEPTANCE_REPORT.md](FINAL_ACCEPTANCE_REPORT.md), dated 2 November 2026. Full transformation acceptance is BLOCKED.

- [Requirement-by-requirement classification](IMPLEMENTATION_CHECKLIST.md)
- [Screenshot gallery](acceptance/screenshots.html)
- [Raw evidence](acceptance/evidence/manifest.json)

Repeat: `npm run lint`, `npm run build`, `npm run test:foundation`, `npm run check:supabase`, then with a running local server `node scripts/acceptance-http.mjs`. The last command returns nonzero for unmet availability expectations; it performs no valid business writes. Inspect the logs and actual executed assertions, not only test-runner totals. The standalone admin projects suite currently returns before assertions when test credentials are absent.

Use an isolated Supabase target for live integration tests: those suites can create/delete test records and users. Never point them at production by merely copying production keys. Authenticated acceptance must cover login/session/logout, non-admin/expired sessions, CRUD/publication, enquiry readback/status/notes/followups, audit retention, notification scheduling/retry/idempotency, responsive workspace and deployment logs.
