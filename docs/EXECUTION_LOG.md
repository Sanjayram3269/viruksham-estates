# Transformation execution — 2 November 2026

The original acceptance evidence in `docs/acceptance` is retained. Current work is recorded here and in `docs/execution/evidence`. The 459 original requirement IDs remain the baseline; source changes alone do not imply DONE.

## A — engineering foundation / first increment

- Next.js and eslint-config-next: 16.4.0 → 16.4.3. Official October 14 advisory fixes are in 16.4.1 or later: https://nextjs.org/blog/nextjs-security-update-october-14-2026.
- Zod: patched to 4.6.7 after npm audit identified GHSA-mrhx-c7xc-m3w5. No unrelated runtime dependency upgrade or bypass.
- Five image warnings fixed with Next Image and a narrowly scoped Unsplash remote image pattern; removed the global anchor-color override that broke CTA contrast.
- Replaced vacuous admin tests with real HTTP/Supabase SSR cookie tests. Isolated credentials, opt-in declaration, explicit target and test user credentials required. Missing prerequisites are explicit skips.
- General enquiry has stricter normalized phone validation, length limits, honeypot, origin check and per-instance attempt limiting. Shared/distributed rate limiting remains a deployment dependency. Project choices and project association use published database records only.
- Public project list/detail/featured sections no longer merge the 17 unapproved static records. Original catalogue is preserved as an unused reconciliation reference. Confirm/import inventory before publication; no production data was deleted.
- Filter reset now controls both the result set and the visible chips/select.
- Executed: build success after Next upgrade; lint zero errors/warnings; foundation 115 pass, 18 explicit skips, zero failures. Logs: `build-a.log`, `lint-bd.log`, `tests-bd.log`. Production dependency audit after Zod patch: zero vulnerabilities (`security-patched.json`). Full dev dependency audit still needs review.

## B–D — frontend and architectural interaction increment

- Added charcoal/stone/bronze/champagne tokens and a dark architectural scene, route-aware entry, scroll reveals and a restrained fine-pointer halo without replacing the system cursor.
- Evaluated R3F/Drei peer compatibility and chose direct Three.js 0.187.0 plus OrbitControls for a single demand-rendered scene. No animation loop; DPR capped at 1.5. `@types/three` and test-only PGlite were added as development dependencies.
- Procedural illustrative model, drag rotation, constrained zoom/reset, touch-capable controls, lazy loading and explicit mobile/reduced-motion opt-in fallback. Approved GLB loader support is provided; real model assets are not supplied.
- Actual browser evidence: `3d-initial.jpg` 43°, `3d-rotated.jpg` −132°, zoomed image and `3d-reset.jpg` 43°. This proves interactive geometry rather than CSS scaling. Physical mobile touch and context-loss recovery remain unverified.
- Build and initial lint pass after scene addition. Further operations work is being verified separately before commit.

## E–G — operations increment in progress

- Additive migration 008 defines enquiry notes/tasks, settings, notification preferences, durable jobs/notifications/attempts/run history, transactional audit triggers and an authorized update RPC.
- A database worker creates in-app reminders for enquiry/SLA/follow-up/daily/weekly events, records executions and deduplicates jobs. An optional pg_cron setup script is supplied separately; it has **not** been enabled on any deployed project.
- Real PostgreSQL execution via isolated in-memory PGlite applied all migrations and verified enquiry notifications, SLA reminders, overdue followups, idempotency, status audit and anonymous denial. Evidence is test-database execution, **not deployed Supabase or external delivery**.
- Migration has not been applied to the existing backend. Production schema changes, external delivery and live scheduler verification remain gated by the user's rollout constraints and missing isolated Supabase access.


## Final verified checkpoint

Source commits: `8fbf83d` (security/tests/enquiries), `16eccc0` (real 3D/motion), `00499ff` (persisted operations), `7f19358` (public content/SEO/performance), `eac4f1c` (full-frame image sizing), `f765785` (stale reminder suppression). Baseline evidence is committed as `5694c40`.

Final checks: lint 0 errors/warnings; build exit 0; 118 tests pass, 18 explicit external skips, 0 fail; 37/37 HTTP checks; latest Lighthouse home 95/100/100/100 and contact 80/100/100/100. Prior higher/lower Lighthouse runs are retained to show measurement variation.

The owner confirmed the domain is not final and an isolated Supabase test project is unavailable. The existing environment files and original untracked Supabase CLI files remain untouched. No production schema/scheduler changes, real external sends, approved-company content publication or deployment were performed. Authenticated acceptance and unattended hosted execution remain BLOCKED.

Current row counts: 35 DONE / 381 PARTIAL / 43 BLOCKED, preserving all 459 IDs. The final evidence gallery distinguishes real public screens, 3D interactions and protected-admin redirects. See `docs/execution/ACCEPTANCE_UPDATE.md` for the complete scope and remaining engineering/business dependencies.
