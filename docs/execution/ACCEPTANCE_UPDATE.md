# Implementation acceptance update — 2 November 2026

**Result: substantial implementation completed and committed; production release remains BLOCKED.** The earlier audit is preserved in `docs/acceptance`. Current source revision: `f765785` (including preceding implementation commits). No production database migration, external message, final company photography or production deployment was performed.

## Verified results

| Check | Actual outcome | Evidence |
|---|---|---|
| Lint | Exit 0; zero errors and warnings | [lint-final.log](evidence/lint-final.log) |
| Production build | Exit 0; Next.js 16.4.3, TypeScript and static generation succeed | [build-final.log](evidence/build-final.log) |
| Automated tests | 136 tests: **118 pass, 18 explicit skips, 0 failures** | [tests-final.log](evidence/tests-final.log) |
| External authenticated/database cases | BLOCKED; no isolated Supabase test project, confirmed by owner | Skip reasons are retained per test; no vacuous passes |
| HTTP smoke tests | **37/37 pass**, with no valid enquiry/business writes | [http-release.json](evidence/http-release.json) |
| Runtime dependency audit | Zero vulnerabilities after Next.js/Zod patches | [security-patched.json](evidence/security-patched.json) |
| Full dependency audit | 16 moderate development-tool findings remain, rooted in minimatch and ESLint tooling; no high/critical findings | [audit-full.json](evidence/audit-full.json); no forced major override/downgrade |
| Homepage Lighthouse, latest run | **95 performance / 100 accessibility / 100 best practices / 100 SEO** | [JSON](evidence/lighthouse-home-release.report.json), [HTML](evidence/lighthouse-home-release.report.html) |
| Contact Lighthouse, latest run | **80 / 100 / 100 / 100** | [JSON](evidence/lighthouse-contact-release.report.json), [HTML](evidence/lighthouse-contact-release.report.html) |
| Responsive checks | No document overflow on 16 desktop/mobile route probes; six fixed public tablet routes also checked | [desktop/mobile](evidence/responsive-release.json), [tablet](evidence/tablet-release.json) |

Lighthouse used Chrome headless and the default mobile simulation against a local production server. Scores vary between runs; the final numbers above are not cherry-picked from the higher earlier runs. Both latest runs meet the requested minimums. They do not establish deployed performance or all-route accessibility. Physical iOS/Android, screen-reader and reduced-motion emulation checks remain unverified.

## Working increments and commits

| Increment | Implementation and evidence | Status |
|---|---|---|
| A1 security/build | `8fbf83d`: Next.js/eslint-config-next 16.4.0→16.4.3; Zod 4.6.7; no security bypass. The [official October advisory](https://nextjs.org/blog/nextjs-security-update-october-14-2026) and npm audit informed the patches. | DONE for build/security patch scope |
| A2 tests | Real HTTP/Supabase SSR cookie harness, explicit isolated-target opt-in/fingerprint and per-test skip reasons; independently runnable unit/PostgreSQL tests. | PARTIAL; hosted authenticated execution blocked |
| A3 enquiry/data quality | Phone normalization/validation, consent/length/size/origin checks, honeypot and per-instance attempt limit; project selector and association validate against published DB rows; filter reset controls visible state. Static catalogue fallback removed. | PARTIAL; valid submission/readback on an isolated backend remains blocked |
| B–D experience | `16eccc0`, `7f19358`: refined design tokens/contrast, Next Image, readable server-rendered headings, route/scroll progression, pointer halo and real demand-rendered Three.js study. | PARTIAL overall; core 3D interactions verified |
| E project/admin | `00499ff`: real dashboard queries, duplicate-as-draft RPC, archive/restore, draft preview, project enquiry navigation, approved URL media slots and journal draft/publish editor. | PARTIAL; authenticated UI not exercised |
| F CRM | `00499ff`: enquiry lifecycle/priority/assignment, internal notes, due/assignee/reminder tasks, completion/rescheduling/history and transactional audit triggers/RPC. | PARTIAL; SQL execution verified, hosted UI blocked |
| G notifications | `00499ff` plus `7f19358`: persisted jobs/inbox/attempts/run history, preferences, due/overdue/SLA and daily/weekly summaries, retries/idempotency and health events. | PARTIAL; database worker verified locally; hosted unattended cron not enabled |
| H platform quality | `7f19358`: Supabase journal reading flow, plain-text safety, share/progress/related links, robots, sitemap/canonical configuration, Open Graph generation, anonymous-only public caching with mutation invalidation; measured Lighthouse. | PARTIAL; domain/content/hosted policies and all-route QA remain |
| Visual correction | `eac4f1c`: final capture found and fixed global image-height precedence; the hero now fills its frame. Build/lint rerun successfully. | DONE for observed sizing defect |
| I release | Current checklist and evidence updated; production deployment/configuration not attempted. | BLOCKED |

The original 459 IDs are preserved in the [current checklist](../IMPLEMENTATION_CHECKLIST.md) with baseline/current status, latest evidence, related commit, test result, remaining dependency and verification date. Current classification: **35 DONE / 381 PARTIAL / 43 BLOCKED**. Counts include process tasks and are not a product completion percentage.

## Actual 3D evidence

- Real procedural geometry rendered through Three.js, with perspective camera, material/lighting, bounded zoom and OrbitControls. It is explicitly labelled an illustrative architectural concept, not an actual development.
- Browser drag changed camera angle **43°→−132°**; reset restored **43°**. Separate screenshots record the initial, dragged, zoomed and reset views.
- At 390px, a static mobile opt-in appeared. After activation, keyboard Enter on “Rotate left” changed the angle **43°→28°**. No physical touch test is claimed.
- No continuous animation loop; render is driven by controls/resize. DPR is capped at 1.5. Loading/static/error handling and future GLB replacement exist, but forced error/context-loss, real GLB assets and reduced-motion emulation remain PARTIAL.
- Animated lighting, scroll-driven camera, hotspots, magnetic controls and more elaborate curtain/unfolding choreography are not represented as completed.

[Interaction results](evidence/3d-interaction.json) · [Final scene](evidence/3d-release.jpg) · [Screenshot gallery](screenshots.html).

## Actual notification and audit execution

The complete migration chain ran in an isolated **PGlite PostgreSQL** instance. Tests inserted explicit fixtures and executed the actual database worker/functions:

- New enquiry → durable event → in-app notification.
- Uncontacted SLA and overdue follow-up generation.
- Repeated worker invocation without duplicate delivered notifications.
- Stale queued follow-up/SLA reminders are suppressed after a task revision or contact status changes (`f765785`); rescheduling suppression is exercised in the database test.
- Injected notification failure → retained failed attempt/backoff → recovered delivery.
- Five failed attempts → terminal failure plus system-health notification.
- Timezone validation and deduplicated daily/weekly summary execution.
- Injected audit failure → enquiry status update rolled back.
- Anonymous/non-admin denial, duplicate project staying draft and archived project publication prevention.

Evidence: [notification-execution.json](evidence/notification-execution.json), [PostgreSQL test](../../tests/operations-database.test.mjs). This is real SQL execution in a test database, **not hosted Supabase, unattended pg_cron or external email delivery**. The new migration and separate cron activation script are ready for review; neither has been applied to production.

## Admin and public-data limits

Every new admin route was checked anonymously and redirected to login. All API guards exercised by the HTTP suite denied anonymous access. [Admin route evidence](evidence/admin-route-evidence.json) and gallery images show the actual redirects. Authenticated login/session/logout, CRUD/publication/media/journal, CRM UI and notification read/unread acceptance remain BLOCKED until isolated test access exists. No credentials were guessed or requested in chat.

Public projects now have one authority: published Supabase records. The configured backend currently returns no published inventory. The old 17 entries are retained only as an unused reconciliation reference; the older screenshots remain historical. Project details and articles intentionally return 404 for unavailable content. No company articles, availability, prices or project statuses were fabricated to populate the experience.

The enquiry form's initial successful live submission remains baseline evidence. In this execution, only non-destructive invalid-form/API checks were performed against the configured backend; no new valid production enquiry was created. Persistence, association and admin readback must be retested with isolated fixtures.

## Owner-confirmed inputs and remaining work

1. **No finalized public domain.** `NEXT_PUBLIC_SITE_URL` controls production canonicals, social metadata base and sitemap URLs after configuration/build. Until then, the local preview origin remains, canonicals are omitted and the sitemap is empty. The SEO unit test proves configured-origin propagation; no production domain was invented.
2. **No isolated Supabase test project yet.** Owner explicitly requested non-destructive checks only. Configure the variables in the [runbook](../OPERATIONS_RUNBOOK.md) later; never point disposable fixtures at production.
3. Review/apply migration 008 to the isolated project, test authenticated workflows, then approve production rollout. The new operations UI expects the new schema and reports migration/permission failures explicitly.
4. Enable pg_cron only after review and verify unattended runs in `cron.job_run_details`. Operational escalation rules still need business decisions and additional implementation beyond current overdue priority.
5. Approve/import project inventory, statuses, descriptions, amenities, availability/pricing, location details and journal content. Confirm founder claims and public contact details/hours. Company photos/renders/plans/models remain replaceable future inputs.
6. External delivery requires provider selection, verified sender/domain, secure credentials, approved recipients and explicit send authorization. No external provider integration or successful delivery is claimed.
7. Review the remaining dev-tool audit findings, extend physical-device/reduced-motion/error-fallback tests and run deployed accessibility/performance checks before release.
8. Journal featured-article/category discovery and advanced motion polish remain incomplete; none is marked DONE solely because related code exists.

There is no push or production deployment. Source is committed on the existing `main` branch. The original untracked Supabase CLI configuration files were left untouched.
