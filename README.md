Current implementation and verification: [acceptance update](docs/execution/ACCEPTANCE_UPDATE.md), [459-ID checklist](docs/IMPLEMENTATION_CHECKLIST.md), [operations runbook](docs/OPERATIONS_RUNBOOK.md). The operations migration is not deployed; use isolated test credentials only. Production release is not yet signed off.

# Viruksham Estates

A refined real-estate portfolio and private administration workspace built with Next.js App Router, React, Tailwind CSS v4, and Supabase.

## Public experience

- / — editorial hero, brand story, portfolio preview, principles and contact CTA.
- /projects — searchable published project catalogue with category/status filters.
- /projects/[slug] — dedicated project details, highlights, amenities, media gallery placeholders and contextual enquiry form.
- /about — company philosophy and story.
- /journal — editorial landing for articles and insights.
- /contact — enquiry form connected to the enquiries API.

## Admin experience

- /admin/login — private administrator sign-in.
- /admin/dashboard — live database counts, latest enquiries and quick actions.
- /admin/projects — search, publication filter, edit, preview and guarded delete for projects.
- /admin/projects/new and /admin/projects/[id]/edit — project create/update forms.
- /admin/enquiries — protected enquiries inbox with search, status filtering and persisted status changes.

Admin pages and API endpoints use the existing server-side administrator authorization. Enquiry status updates also attempt to append an event to the immutable activity_logs table.

## Design direction

The refreshed direction uses a warm architectural palette, forest-green / clay accents, editorial serif typography, responsive navigation, layered project cards, modest hover depth, reduced-motion support, and illustrated architectural placeholders.

**Placeholder imagery is illustrative only.** Replace it with Viruksham Estates' own approved photography, plans, and renders before launch. Do not present the illustrations as completed real projects. No unverified project statistics or phone numbers are fabricated.

The component patterns are original implementations inspired by contemporary editorial real-estate design and animation conventions; no extra 3D runtime was added. Existing Framer Motion and Lucide dependencies are reused.

## Development

```bash
npm install
npm run dev
npm run lint
npm run build
npm run test:foundation
```

Copy the required Supabase URL and publishable key into an ignored local .env.local. Never commit credentials or put service-role keys in client-side code.

## Database

The ordered Supabase migrations live in supabase/migrations. Apply them with the Supabase CLI using the intended linked project and review the migration plan before applying schema or permission changes. Provision administrators through the checked-in safe provisioning snippet; there is no public admin sign-up.

For local development, start the local stack with `npx supabase start` and apply pending local migrations with `npx supabase migration up --local`. Do not run `supabase db reset` against any database that holds data you need.

## Testing

There are two groups of tests. Both live in `tests/*.test.mjs`.

### Unit and source tests

These need no running services: schema source checks, validation tests, auth unit tests, SEO checks and the in-memory PGlite database tests. They run in any Node.js 22 environment:

```bash
node --experimental-strip-types --test tests/admin-auth.test.mjs
node --experimental-strip-types --test tests/operations-database.test.mjs
```

`npm run test:foundation` runs all test files. It needs the live test environment below, because the integration tests must not silently skip.

### Live integration tests

These need a running local Supabase stack and a running application server:

- `tests/schema-integration.test.mjs` runtime suite — live RLS, consent, audit and ownership checks.
- `tests/admin-projects-api.test.mjs` — live admin project API against the running app.

Prerequisite: `npx supabase start` with migrations applied locally. Use only local or disposable test credentials. Never point these variables at staging or production.

Required environment variables:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Local API URL, for example `http://127.0.0.1:54321` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Local `sb_publishable_...` key from `npx supabase status -o env` |
| `NEXT_PUBLIC_SITE_URL` | `http://127.0.0.1:3000` |
| `SUPABASE_SERVICE_ROLE_KEY` | Local service-role key, server-side only |
| `TEST_SUPABASE_URL` | Local API URL, same as `NEXT_PUBLIC_SUPABASE_URL` |
| `TEST_SUPABASE_ANON_KEY` | Local anon/publishable key |
| `TEST_SUPABASE_SERVICE_KEY` | Local service-role key |
| `TEST_SUPABASE_ISOLATED` | Must be `true`; enables runtime integration tests |
| `TEST_APP_URL` | `http://127.0.0.1:3000`; must point to the running app |
| `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD` | Disposable local admin user with an `admin` profile |
| `TEST_NONADMIN_EMAIL`, `TEST_NONADMIN_PASSWORD` | Disposable local customer user |
| `APP_INTEGRATION_TEST_MODE` | Must be `true` on the app server for the admin API test |

Start the app with `APP_INTEGRATION_TEST_MODE=true` and the same local Supabase values. When a required integration variable is missing, the runtime and API tests report `SKIP` with a `BLOCKED` reason instead of passing. CI treats any skipped test as a failure.

### Sequential test run

Run the test files one at a time. Live tests share the same local database and rate-limit buckets, so parallel runs can interfere:

```bash
for f in tests/*.test.mjs; do
  node --experimental-strip-types --test "$f" || exit 1
done
```

### Lint status

`npm run lint` runs repository-wide ESLint. The repository currently has known pre-existing lint debt, so run lint on changed files as the required check:

```bash
npx eslint path/to/changed-file.ts
```

Do not report repository-wide lint as clean while this debt remains. Do not add new lint errors.

## Verification notes

The earlier premium refresh was committed on branch feat/premium-estate-experience. Current Phase 0–5 local verification results are in `ACCELERATED_DELIVERY_STATUS.md`, `BACKEND_VERIFICATION_REPORT.md`, and `PHASE_0_TO_5_CLOSURE_MATRIX.md`. Hosted staging verification is still blocked pending a database pooler connection and approval.

## Production checklist

- Replace all media illustrations with approved original project assets.
- Confirm project descriptions, prices, availability, company contact details, and office information with the business.
- Verify project create/edit/publish and public catalogue visibility against Supabase.
- Submit a test enquiry and confirm it appears in the admin inbox and status changes are audited.
- Review the full RLS/security posture and configure production environment variables.
- Upgrade Next.js and eslint-config-next to a supported patched release and regenerate package-lock.json using npm before production deployment.
