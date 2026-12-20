# Viruksham Estates — Post-Redesign Audit and Hardening

Date: 20 December 2026
Branch: `feature/editorial-luxury-redesign-v2`
Baseline commit: `f5fa3b4` (redesign v2). All fixes below are in the follow-up hardening commit on this branch. Nothing was pushed, deployed or merged.

## 1. Defects found and fixed

| # | Defect | Cause | Fix |
| --- | --- | --- | --- |
| 1 | Unknown project/journal slugs rendered the custom 404 page but returned **HTTP 200** | `app/(site)/loading.tsx` opened a Suspense boundary, so the status was already sent before `notFound()` ran | Deleted `app/(site)/loading.tsx`; unknown slugs now return HTTP 404 with the not-found UI and `noindex` |
| 2 | Enquiry form returned 403 "Submit the form from this website." from a real browser | `/api/enquiries` compared `Origin` with `request.nextUrl.origin` only, which differs from the `Host` header behind a proxy or on `127.0.0.1` | `isSameOrigin()` now accepts `nextUrl.origin`, the `Host` header and `x-forwarded-host`; cross-origin and malformed origins still return 403 |
| 3 | Bronze small text failed WCAG AA contrast (3.25–3.95:1) | `--bronze: #9c744a` too light on sand/ivory/cream, and a hardcoded `#a77c51` in Featured Projects | `--bronze` is now `#7d5730` (4.97 sand / 5.68 ivory / 6.04 cream); hardcoded `#a77c51` replaced with `var(--bronze)` |
| 4 | Several small white or charcoal hover/count texts failed contrast | `text-white/40`, `text-white/45`, `text-[var(--charcoal)]/60` on dark/tinted backgrounds | Raised to `text-white/60` (6.96:1 on `#161b16`), `/65` and `/80` in footer, sections, explorer and showcase |
| 5 | `label-content-name-mismatch` on brand link, project/work/journal cards and gallery buttons | Visible text was not contained in the `aria-label` (punctuation tokens broke matching) | Replaced those `aria-label`s with content-based accessible names plus `sr-only` text (BrandMark, WorkCard, ProjectCard, JournalCard, MediaGallery); emblem SVG is `aria-hidden` |
| 6 | Gallery thumbnails hid the focus ring | `focus-visible:outline-none` on gallery buttons | Removed the class so the global focus outline applies |
| 7 | No keyboard skip link | Missing | Added "Skip to main content" in `app/(site)/layout.tsx` and `id="main-content"` on `<main>` |
| 8 | Enquiry project error had no `aria-invalid`/`aria-describedby`; none on the project select | Missing wiring | Added `aria-invalid`, `aria-describedby` and `id="enquiry-project-error"` |
| 9 | Next.js 16.4.3 had a known security advisory (dev tooling audit) | Outdated patch | Upgraded `next` and `eslint-config-next` to exact `16.5.3` (latest patch; no breaking changes found). `npm audit --omit=dev` → 0 vulnerabilities |

## 2. Route status (final production build, `npx next start -H 127.0.0.1 -p 3001`)

| Route | Status |
| --- | --- |
| `/` | 200 |
| `/projects` | 200 |
| `/projects/commercial-complex-chitlapakkam`, `/projects/gopal-house-east-tambaram` | 200 |
| `/projects/<unknown>` | **404** (custom not-found page, `noindex`) |
| `/journal` | 200 |
| `/journal/<unknown>` | **404** (custom not-found page, `noindex`) |
| `/about`, `/founder-journey`, `/contact`, `/admin/login` | 200 |
| `/nope` | 404 |
| `/admin/dashboard` (no session) | 307 → `/admin/login?next=...` |
| `/api/admin/*` (no session) | 401 |
| `/robots.txt`, `/sitemap.xml`, `/opengraph-image` | 200 |

## 3. Supabase status

- `.env.local` values are valid (HTTPS project URL, `sb_publishable_` key, 46 chars).
- **Network blocker on this machine:** system DNS, `1.1.1.1` and `8.8.8.8` all answer `127.0.0.1` for `*.supabase.co`; DNS-over-HTTPS returns the real IPs (`104.18.38.10` / `172.64.149.246`), and a direct `curl --resolve` to the real IP works. This is a local DNS issue, not an app or Supabase problem. System DNS/hosts were not modified.
- Real read-only checks (direct curl to the real IP): auth settings `200`; anon `projects` and `journal_posts` `200` with `Content-Range: */0` (0 visible rows); anon `enquiries` and `profiles` `401` (RLS protected, expected).
- Because DNS fails, `supabase-js` retries the fetch 4 times (~7.2 s), which explains the slow TTFB on DB-backed pages (`/projects`, `/projects/<slug>`) only while DNS is blocked. The app catches the error and degrades gracefully.
- No published DB projects or journal posts exist, so DB project detail, journal detail and the project dropdown cannot show live rows. No rows were written.

## 4. Enquiry workflow

No live enquiry INSERT was sent to the production Supabase project (data protection).

| Check | Result |
| --- | --- |
| Empty body | 422 |
| Invalid email | 422 |
| `PROJECT` type without slug | 422 |
| Cross-origin `https://evil.example` | 403 |
| Malformed origin | 403 |
| Same-origin `http://127.0.0.1:3001` (valid payload) | accepted by origin check, reaches DB, returns 500 while DNS is blocked |
| No `Origin` header (valid payload) | accepted, reaches DB, 500 while DNS is blocked |
| 6th invalid attempt from one IP | 429 (rate limit) |
| Honeypot / consent / oversized checks | pass via `scripts/verify-release.mjs` |
| Browser: empty submit | 5 field errors, 5 `aria-invalid="true"` |
| Browser: invalid email | 1 error (email), 0 fetch calls |
| Browser: `PROJECT` with no project | alert "Select a published project, or choose a general enquiry." |
| Browser: project selector | only "General enquiry / help me choose" (DB has 0 projects) |
| Browser: company work page | "Enquiring about Commercial Complex, Chitlapakkam", 8 inputs, no project select |
| Browser: loading state | button disabled, spinner, "Sending enquiry…"; extra clicks ignored (1 request) |
| Browser: success (intercepted 201) | status "Thank you. Your enquiry has been received."; clears name, email, message, consent |

## 5. Admin status

- `/admin/login` empty submit → "Please enter your administrator email address."
- Dummy credentials → "Failed to fetch" (browser cannot resolve Supabase because of the DNS block), stays on `/admin/login`.
- Successful admin login, dashboard data and project editing were **not** verified: no real credentials were provided and Supabase DNS is blocked.

## 6. Keyboard and media checks

- Real Tab sequence (headless Chrome CDP): skip link → brand → Home → Projects → Our Story, each with a 2 px solid `#7d5730` outline; skip link becomes visible on focus.
- Mobile menu at 390 px: opens with 7 links, no horizontal overflow, Escape closes it.
- Gallery / document dialog: opens ("Document preview: Oonjal Vinayagar Nagar"), has Original link, closes with the close button.
- 3 videos: `controls`, `preload="metadata"`, no autoplay.

## 7. Responsive QA

`scripts/verify` visual pass (record in `docs/redesign-v2/qa/responsive-qa.json`): 9 routes × 5 widths (1440, 1280, 768, 390, 360 px) = 45 combinations.

- 0 horizontal overflow, 0 broken images, no clipped `h1`, footer present on every route/width.
- Reduced motion: 0 animations, 0 low-opacity elements.
- Only console error: expected 404 document status on `/projects/not-a-published-project`.
- Only overflow "offender": the intentionally off-screen honeypot field (`-left-[10000px]`).
- Screenshots in `docs/redesign-v2/qa/`: `home-1440.png`, `home-1280.png`, `projects-768.png`, `home-390.png`, `contact-360.png`, `project-work-390.png`, `journal-390.png` (reviewed visually).

## 8. Lighthouse (final build, local production server)

JSON reports in `docs/redesign-v2/qa/lighthouse-*.json`.

| Run | Perf | A11y | Best practices | SEO | LCP | CLS | TBT | TTFB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| home mobile | 100 | 100 | 100 | 100 | 1.2 s | 0 | 40 ms | 10 ms |
| home desktop | 100 | 100 | 100 | 100 | 0.3 s | 0 | 0 ms | 20 ms |
| contact mobile | 100 | 100 | 100 | 100 | 1.1 s | 0 | 60 ms | 20 ms |
| project mobile (`/projects/commercial-complex-chitlapakkam`) | 82 | 100 | 100 | 100 | 0.8 s | 0 | 360 ms | 7,080 ms * |
| projects desktop (`/projects`) | 90 | 100 | 100 | 100 | 0.8 s | 0 | 20 ms | 7,090 ms * |
| journal mobile | 99 | 100 | 100 | 100 | 2.2 s | 0 | 50 ms | 20 ms |

\* TTFB of ~7 s is caused by the local Supabase DNS failure and client retries, not by page code. `color-contrast` and `label-content-name-mismatch` audit score 1 and 0 failing items on every run.

## 9. Automated checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | exit 0 |
| ESLint | `npm run lint` | exit 0 |
| Production build | `npm run build` | exit 0, 29/29 routes; expected logged `[journal] Failed to load published posts` is caught |
| Foundation tests | `npm run test:foundation` | 136 tests, 118 pass, 18 skipped, 0 fail, exit 0 |
| Release acceptance | `ACCEPTANCE_BASE_URL=http://127.0.0.1:3001 node scripts/verify-release.mjs` | 37/37 checks passed, exit 0 (also refreshed `docs/execution/evidence/http-release.json`) |
| Production dependency audit | `npm audit --omit=dev` | 0 vulnerabilities |

## 10. Blockers and follow-ups

1. **Local DNS returns `127.0.0.1` for `*.supabase.co`.** Fix the resolver or hosts configuration on this machine, then re-test live enquiry submission, admin login and DB-backed project/journal pages.
2. **No published DB projects or journal posts.** The project dropdown shows only the general enquiry option until rows are published.
3. **Successful admin login not verified** (no credentials, DNS blocked).
4. **Live enquiry INSERT not performed** (data protection on production database). Verified with an intercepted 201 response in the browser.
5. **Next.js 16.4.3 → 16.5.3** applied; `npm audit` without `--omit=dev` still lists dev-only advisories in transitive dev tooling (not shipped).

## 11. Changed files

- `app/(site)/layout.tsx`, `app/(site)/loading.tsx` (deleted), `app/api/enquiries/route.ts`, `app/globals.css`, `lib/design-tokens.ts`
- `components/brand/brand-mark.tsx`, `components/forms/enquiry-form.tsx`, `components/journal/journal-card.tsx`, `components/layout/site-footer.tsx`, `components/media/media-gallery.tsx`, `components/projects/company-media-showcase.tsx`, `components/projects/project-card.tsx`, `components/projects/work-card.tsx`, `components/projects/work-explorer.tsx`, `components/sections/about-story.tsx`, `components/sections/company-in-motion.tsx`, `components/sections/featured-projects.tsx`, `components/sections/leadership-preview.tsx`
- `package.json`, `package-lock.json` (next 16.5.3)
- `docs/execution/evidence/http-release.json` (test evidence)
- `docs/redesign-v2/POST_REDESIGN_QA.md`, `docs/redesign-v2/qa/*` (new QA evidence)

Unrelated working-tree changes left unstaged: `docs/execution/evidence/notification-execution.json`, `public/images/`, `supabase/.gitignore`, `supabase/config.toml`.
