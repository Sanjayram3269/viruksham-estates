# QA and acceptance

The authoritative assessment is [FINAL_ACCEPTANCE_REPORT.md](FINAL_ACCEPTANCE_REPORT.md), dated 2 November 2026. Full transformation acceptance is BLOCKED.

- [Requirement-by-requirement classification](IMPLEMENTATION_CHECKLIST.md)
- [Screenshot gallery](acceptance/screenshots.html)
- [Raw evidence](acceptance/evidence/manifest.json)

Repeat: `npm run lint`, `npm run build`, `npm run test:foundation`, `npm run check:supabase`, then with a running local server `node scripts/acceptance-http.mjs`. The last command returns nonzero for unmet availability expectations; it performs no valid business writes. Inspect the logs and actual executed assertions, not only test-runner totals. The standalone admin projects suite currently returns before assertions when test credentials are absent.

Use an isolated Supabase target for live integration tests: those suites can create/delete test records and users. Never point them at production by merely copying production keys. Authenticated acceptance must cover login/session/logout, non-admin/expired sessions, CRUD/publication, enquiry readback/status/notes/followups, audit retention, notification scheduling/retry/idempotency, responsive workspace and deployment logs.
