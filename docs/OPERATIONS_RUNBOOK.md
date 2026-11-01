# Isolated verification and rollout

The new operations migration is implemented and has executed in isolated PGlite PostgreSQL tests. It has **not** been applied to the configured Supabase backend. Do not release the new admin workflows against the old schema. No production mutation or external message is authorized by this runbook alone.

## Test configuration

Create an ignored `.env.test.local` yourself with a dedicated disposable Supabase project and explicit test users. Keep the existing `.env.local` unchanged. Names required:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
TEST_SUPABASE_URL=
TEST_SUPABASE_ANON_KEY=
TEST_SUPABASE_SERVICE_KEY=
TEST_SUPABASE_ISOLATED=true
TEST_SUPABASE_PROJECT_REF=
TEST_ADMIN_EMAIL=
TEST_ADMIN_PASSWORD=
TEST_NONADMIN_EMAIL=
TEST_NONADMIN_PASSWORD=
TEST_APP_URL=http://localhost:3100
APP_INTEGRATION_TEST_MODE=true
PRODUCTION_SUPABASE_URL=
```

The two Supabase URLs must identify the same isolated test instance. The application requires a modern `sb_publishable_` public key; service credentials are test-runner-only. A hosted test instance additionally requires its exact project reference. `PRODUCTION_SUPABASE_URL` is a denylist guard. Never declare a production instance disposable.

Apply migrations 001–008 to the empty isolated instance using the normal Supabase migration workflow. Seed an authorized administrator profile and an ordinary authenticated test user without an admin profile. Do not use real customers or live business records as fixtures.

Start the test application:

```powershell
node --env-file=.env.test.local node_modules/next/dist/bin/next dev --port 3100
```

Run from another terminal:

```powershell
node --env-file=.env.test.local --experimental-strip-types --test tests/*.test.mjs
```

The authenticated API test checks the app's isolated-target fingerprint **before** any project mutation. Schema integration tests create/delete fixtures and auth users; they are intentionally opt-in. Without configuration, 18 external integration cases report explicit BLOCKED skips. The PGlite test always runs independently and never connects to production.

## Internal notification execution

Review migration `20261102000008_operations.sql`. It adds notes/tasks/preferences/settings, persistent job/inbox/attempt/run tables, audit triggers, atomic enquiry update and project duplication RPCs. Anonymous access to the job worker is revoked. The worker writes internal in-app notifications; it does not send email/SMS/WhatsApp.

After the migration is verified in the isolated project, run the worker from the database's privileged SQL console:

```sql
SELECT public.run_operational_automation();
SELECT * FROM public.automation_runs ORDER BY started_at DESC LIMIT 10;
SELECT category,status,attempts,last_error FROM public.notification_jobs ORDER BY created_at DESC LIMIT 20;
```

Enable the scheduler in that isolated project with the separately reviewable `supabase/operations/enable-cron.sql`. Supabase's [Cron documentation](https://supabase.com/docs/guides/cron) describes the durable pg_cron execution engine. Verify at least two unattended executions in `cron.job_run_details`; browser activity is not execution evidence. New enquiry and project changes enqueue durable events; the minutely worker delivers them. It also generates due/overdue/SLA reminders and deduplicated summaries using each administrator's timezone. Missed summary hours catch up later in the local day; weekly summaries use a week key. Retries back off to five attempts; terminal failure produces a system-health job.

The test evidence `docs/execution/evidence/notification-execution.json` records actual isolated SQL execution, including an injected failure/recovery and audit rollback. It does not establish hosted cron execution or external delivery.

## Public content and configuration

- Reconcile the historical 17-entry catalogue with the owner. Public list/detail/featured sections now use published Supabase rows only. Unapproved inventory is never silently republished.
- Add approved journal text through `/admin/journal`; publication requires an explicit approval checkbox. Content renders as plain text paragraphs rather than untrusted HTML.
- Approved media URLs can be added in the project editor. Images/plans/walkthroughs remain replaceable slots. No final company photos were added.
- Set `NEXT_PUBLIC_SITE_URL` to the approved HTTPS origin before the production build. Without it, canonicals are omitted, the sitemap is empty and social-image URLs use the local preview origin. This is an explicit release blocker, not an invented company domain.
- Public project/journal cache uses an anonymous client, expires after 60 seconds and is invalidated after project/journal mutation. It never inherits an administrator session.
- The enquiry route uses origin/size checks, a honeypot and a per-instance IP attempt limit. Configure the hosting proxy to overwrite `x-forwarded-for`; multiple replicas require a shared IP limiter or edge rate limit. Migration 008 also supplies persistent per-contact throttling and database field validation, covering direct anonymous inserts. A managed bot challenge is still a deployment consideration for sustained abuse.
- Business settings persist internally. Public address/hours already in the site still require business approval; saving the internal profile does not itself publish unapproved contact data.

## External delivery and production gate

No provider is installed/configured. Suitable options for a later authorized email channel include [Resend's Node integration](https://resend.com/docs/send-with-nodejs) (API key plus verified domain) or [Postmark's Email API](https://postmarkapp.com/developer/api/email-api) (server token plus confirmed sender). Select a provider with the owner; do not install/configure one speculatively. Keep credentials server-side, authorize recipients, add delivery IDs/webhook handling and test sandbox delivery before approving real sends. Internal notifications do not depend on this choice.

Before production: obtain explicit rollout approval for the schema/scheduler changes, verify backup/recovery plans, review live RLS and grants, run authenticated login/logout/session/CRUD/CRM/media/journal tests, capture actual admin screens, check timezone/SLA/escalation rules, confirm public data/domain, rerun Lighthouse on the deployment and inspect scheduler logs. No production deployment has been performed.
