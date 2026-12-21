# Viruksham Estates — Supabase Connectivity, Admin Verification and Refinement

Date: 21 December 2026
Branch: `feature/editorial-luxury-redesign-v2`

## 1. Supabase connectivity — root cause

The failure is in **local UDP DNS resolution**, not in the app, Node.js alone, or Supabase.

| Check | Result |
| --- | --- |
| System DNS (Wi-Fi: 8.8.8.8, 1.1.1.1) over UDP for `svknmiwoqpoaeebwtngg.supabase.co` | `127.0.0.1` |
| Direct `nslookup ... 1.1.1.1` over UDP | `127.0.0.1` |
| `nslookup -vc ... 1.1.1.1` over TCP | `172.64.149.246`, `104.18.38.10` |
| Cloudflare and Google DNS-over-HTTPS | `172.64.149.246`, `104.18.38.10` |
| Node.js `dns.lookup` (uses the OS resolver) | `127.0.0.1` while UDP DNS is rewritten |
| Browser | Uses the same OS resolver, so it is affected the same way |
| Direct HTTPS via DoH-resolved address | Reaches Supabase (expected 404 on `/`; Auth API works) |

So UDP port 53 answers for this hostname are rewritten to loopback on this machine/network path. DNS over TCP and DNS-over-HTTPS are clean. No Windows DNS or security settings were changed.

### Opt-in local development workaround

`scripts/local-doh-resolver.mjs` is a Node.js preload for local development:

- It tries the normal OS resolver first and changes nothing when DNS is honest.
- Only when the OS resolver returns loopback for a public domain, it retries the lookup through DNS-over-HTTPS (Cloudflare, then Google).
- It does not hardcode any IP address. It is reversible: it only runs when explicitly loaded.
- It affects Node.js processes only. The browser still uses Windows DNS.

Usage:

```bash
# Supabase connectivity check with clear loopback diagnostics
NODE_OPTIONS="--import ./scripts/local-doh-resolver.mjs" npm run check:supabase

# Development / production server with the resolver preload
npm run dev:local-dns
npm run start:local-dns
```

`npm run check:supabase` now detects a loopback answer and reports the local DNS rewrite directly instead of a generic network error.

## 2. Admin authentication

### Verified against the real Supabase project

With the DoH preload for Node and Chrome `--host-resolver-rules` for the browser (test only, not stored in the app):

| Test | Result |
| --- | --- |
| `npm run check:supabase` (Auth settings, publishable key) | Pass |
| Anonymous REST `profiles` | HTTP 401 (RLS blocks, expected) |
| Anonymous REST `enquiries` | HTTP 401 (RLS blocks, expected) |
| Anonymous REST `projects`, `journal_posts` | HTTP 200 (published content readable) |
| Real Auth password grant with dummy credentials | HTTP 400 `invalid_credentials` |
| Browser `/admin/dashboard` without session | Redirect to `/admin/login?next=%2Fadmin%2Fdashboard&error=unauthorized` |
| Browser `/admin/login` render | Pass |
| Browser invalid password submitted to real Supabase | Shows "Incorrect email or password…" in 424 ms; stays on `/admin/login`; button returns to "Sign In to Dashboard" |
| Real `/projects` SSR with real Supabase | 200 in ~0.76 s cold (previously ~7 s while DNS retried) |

Schema and policy review (not runtime-tested without a session):

- `profiles.id` is the primary key and references `auth.users(id)`; the role check constraint accepts only `admin` and `superadmin`.
- Login reads `profiles.role` matched by `profiles.id = user.id`; email never grants admin.
- `profiles` RLS allows `SELECT` only through `public.is_admin()` (authenticated only); the trigger blocks non-superadmin role changes.
- Proxy and server layout repeat the session and role check with timeouts and fail closed.

### Verified with the mock Supabase harness (earlier, commit `808efd7`)

Valid admin login and dashboard redirect, superadmin login, session persistence after refresh, signed-in redirect away from `/admin/login`, logout, invalid password, missing profile, non-admin role, network failure, and timeout with loading reset. These are mocked tests and do not prove real-session behaviour.

### Not yet verified against real Supabase

- Successful login with a real admin or superadmin user, dashboard data, session persistence after refresh and logout on the real project. No real admin credentials were provided, and no accounts were created or changed.

## 3. Website refinement

- **Projects page:** added a real company architectural visualisation behind the hero with a dark gradient; text contrast kept.
- **Journal page:** added a real company architectural visualisation behind the hero on the right, with the same dark gradient.
- **About page:** added "From the ground — Moments from company life", a four-photograph documentary band from the supplied site-launch photos, with notes that dates, project names and identities are not stated.
- **Admin login:** re-skinned to the editorial palette (ivory, cream, charcoal, bronze). No logic changed.
- All imagery comes from `public/viruksham-asset/` through the existing media manifest. No company facts were added.

## 4. Checks

| Check | Result |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run test:foundation` | 158 tests, 140 pass, 18 skipped, 0 fail |
| `npm run build` | exit 0, 29/29 routes |
| `ACCEPTANCE_BASE_URL=http://127.0.0.1:3001 node scripts/verify-release.mjs` | 37/37 passed |
| Real-browser CDP check (real Supabase) | 7/7 passed |

Screenshots: `docs/redesign-v2/qa/v2-admin-login-1440.png`, `v2-projects-hero-1440.png`, `v2-journal-hero-1440.png`, `v2-about-gallery-1440.png`.

## 5. Remaining blockers and next steps

1. **UDP DNS rewrite on the local network path.** Fix at the router, ISP or security-product level (paused by request). For Node-only local work, use the opt-in preload. The browser needs the system DNS fixed to complete real browser login.
2. **No real admin or superadmin credentials.** Create or confirm a Supabase Auth user and a matching `profiles` row with role `admin` or `superadmin`, then repeat login, dashboard, refresh and logout tests with the resolver active.
3. **No published DB projects or journal posts.** Add published rows through the admin or SQL with approval to light up the project listing, project detail pages, project dropdown and journal cards.
