# Viruksham Estates — Editorial Luxury Redesign v2 — Delivery

Date: 20 December 2026
Branch: `feature/editorial-luxury-redesign-v2`
Design system: Cormorant Garamond (display) + Manrope (body) via `next/font/google`; palette tokens in `app/globals.css` and `lib/design-tokens.ts` (ivory `#f5f1e8`, cream `#fbf8f2`, sand `#e9e2d5`, charcoal `#1d221e`, forest `#1d4934`, forest-deep `#142f22`, leaf `#2f7d4f`, bronze `#7d5730`, champagne `#dfc9a7`). Lime is gone from every UI accent; the original green tree logo is unchanged.

## 1. Page-by-page summary

| Route | What it is now |
| --- | --- |
| `/` | Hero with real Commercial Complex visualisation and a glass outlook card; BrandIntroduction with agency facts; FeaturedWorks (3 lead works from the company archive); WhyViruksham (one principles block); CompanyInMotion (3 films + documentary photo strip); FounderStory (founder + roadmap link); Credibility; JournalPreview (founder roadmap feature + posts when available); FinalCta. Duplicate legacy sections were removed from this page. |
| `/projects` | Dark editorial hero ("Spaces shaped by intention."); published DB developments when Supabase responds, with a graceful note when it does not; then the dark company archive (`CompanyMediaShowcase`): 7-work filterable explorer (All / Residential / Commercial), layout documents with dialog preview, 5-photo documentary gallery, and 3 films. |
| `/projects/[slug]` | DB project first (unchanged data model, gallery placeholder when no media). When no DB project matches, a company work profile renders from the manifest: hero with "Company archive" badge and enquiry prompt, labelled cover, overview, related works, enquiry form with `interestLabel`. Unknown slugs render the custom 404 page. |
| `/about` | Dark philosophy hero with documentary photo; "Real estate is about people" point-of-view; `CompanyValues` (3 values + 5 working commitments); `CompanyJourney` (1994 / 2009 / 2019 milestones with source note); `LeadershipPreview` (founder name/role, office film, office address and map link); final CTA. |
| `/founder-journey` | Documentary hero (site-launch photo, 25% opacity) with founder name and role; "Experience is built in layers" intro; full typographic roadmap timeline (7 chapters, 1994–2022) with icons and source notes; documentary gallery of 4 launch photos; link back to Journal. No portrait is implied. |
| `/journal` | Dark hero; founder-roadmap feature card; published posts grid when Supabase returns posts; otherwise an intentional "Notes worth a pause" coming-soon panel with topics and a contact link. |
| `/journal/[slug]` | Preserved DB detail layout, editorial styling, cover image when present, placeholder when not, article tools, related posts. Unknown slugs render the custom 404. |
| `/contact` | Dark hero with documentary photo; contact details (phone, email, address, map link) and office film; enquiry form with unchanged validation plus `interestLabel` support; no invented opening hours. |
| `not-found` | Custom editorial 404 ("This space is not on the plan.") with links to Home and Projects. |
| `(site)/loading` | Removed in post-redesign hardening (it caused HTTP 200 on not-found routes). |
| `/admin/*` | Untouched. |

## 2. Components built and changed

New:
- `lib/media/manifest.ts` — typed manifest for 18 assets, 7 work projects, 3 documents, 5 documentary photos, 3 films, unconfirmed associations, helpers (`getAsset`, `getWorkProject`, `getWorkCover`).
- `lib/company.ts` — verified facts (founder name/role, office address, map URL), roadmap milestones, working principles.
- `components/media/media-gallery.tsx` — client gallery with filters, span layouts for 4/5 photos, and a documents variant with native `<dialog>` preview, note and Original link.
- `components/media/film-player.tsx` — user-controlled video player with title, duration and note.
- `components/projects/work-card.tsx`, `work-explorer.tsx`, `project-profile.tsx` — archive cards/explorer and the shared project profile used by DB and company work pages.
- `components/sections/featured-works.tsx`, `company-in-motion.tsx`, `founder-story.tsx`, `credibility.tsx`.
- `app/(site)/loading.tsx`.

Rewritten: UI primitives (`button`, `container`, `section`, `eyebrow`, `section-heading`, `media-placeholder`, `empty-state`), `Reveal`, `site-header` (6 links incl. Founder's Journey, active underline, mobile menu with Esc close and auto-close on route change), `site-footer`, `brand-mark`, `enquiry-form` (editorial styling + `interestLabel`), all section components, `journal-card` (+`formatJournalDate`), `journal-preview`, `journal-grid`, journal detail page, `project-card`, `project-filters`, `project-media`, `published-project-grid`, `company-media-showcase`, `about-story`, `company-values`, `company-journey`, `leadership-preview`, founder-journey page, `app/(site)/page.tsx`, projects pages, `app/not-found.tsx`.

Also: `app/layout.tsx` fonts/metadata, `app/globals.css` full design system with legacy utility compatibility, `lib/design-tokens.ts`, `next.config.ts` (`remotePatterns: []`, so Unsplash can no longer be optimised).

## 3. Media manifest

See [`MEDIA_MANIFEST.md`](./MEDIA_MANIFEST.md) and [`media-manifest.json`](./media-manifest.json).

## 4. Project and video mappings

- 7 company works → local profiles at `/projects/[slug]` (table in `MEDIA_MANIFEST.md`). Each uses its own visualisation as cover; labels say "Architectural visualisation".
- 3 layout documents → Project archive document gallery only, with verification notes.
- 3 films → `office-film` on About, Contact and Projects archive; the two site-launch films on the Projects archive only, not linked to any project.
- 5 documentary photos → Home strip, Projects gallery, About hero, Founder's Journey gallery, Journal feature, Contact hero. None tied to a named project or person.

## 5. Placeholder inventory

| Where | When shown | Design |
| --- | --- | --- |
| DB project card cover (`ProjectMedia`) | A DB project has no cover URL | Sand stone panel, icon, project title + "approved image to be added" |
| DB project profile cover/gallery | A published DB project has no cover/gallery media | Same premium placeholder; gallery section shows the placeholder and an admin hint |
| Journal post card/detail cover | A DB post has no cover media | Editorial placeholder with journal motif |
| Journal empty state | Supabase returns no posts (or is unreachable) | Designed "Notes worth a pause" panel with topic list and contact link — not a blank page |
| Projects page DB listings | Supabase unreachable | One-line note that listings could not be loaded, plus the full company archive |
| Contact project selector | No DB projects | Selector keeps general enquiry options only |
| Video poster | No poster supplied | No fabricated poster; native player with metadata preload |
| Founder portrait | No approved portrait supplied | Typographic founder card + documentary photo labelled as context |

Company work profiles (manifest-backed) do not render an empty gallery placeholder, because their visualisation and related works fill the page.

## 6. Responsive notes

- Fluid type via `clamp()` on all hero headings; grids collapse from 2–4 columns to 1 on mobile.
- Checked without horizontal overflow at 1440×1000 and 390×844 (`scrollWidth` 1425 and 375 vs viewport).
- Header switches to a hamburger below `lg`; menu shows numbered links 01–06 plus "Start an enquiry".
- On mobile the homepage hero stacks text above the image and buttons go full width.
- Screenshots: `home-desktop.png`, `home-mobile.png`, `home-mobile-menu.png`.

## 7. Motion notes

- `Reveal` uses IntersectionObserver-driven class toggles with short opacity/translate transitions; no layout shift.
- Hover states are limited to transform/opacity/colour transitions (cards, media zoom, arrows).
- AnimatePresence is used only for the mobile menu open/close.
- `@media (prefers-reduced-motion: reduce)` disables reveal transitions, smooth scrolling, animations and hover transforms in `app/globals.css`; header menu and gallery respect reduced motion.

## 8. Accessibility notes

- One `h1` per page; landmarks (`header`, `main`, `footer`, `nav aria-label`).
- Skip link retained; header active link uses `aria-current`, menu button uses `aria-expanded` + `aria-controls`; menu closes on Escape and route change.
- Gallery preview is a native `<dialog>` with `aria-label`, keyboard Escape close, visible close and prev/next controls; thumbnails are real `<button>`s with descriptive `aria-label`s.
- Forms keep labels, `aria-invalid` and error text (`role="alert"`/`aria-describedby`); empty submit shows 5 errors and marks the 5 fields invalid (checked in the browser).
- Decorative grid/circle backgrounds are `aria-hidden`; logos have accessible names; document links open originals in a new tab with `rel="noreferrer"`.
- Focus-visible outlines are defined globally.

## 9. Performance notes

- All company images are local under `/viruksham-asset/` and served through `next/image` with responsive `sizes`; DB external URLs use `unoptimized` (placeholders are shown when no media exists).
- No third-party image hosts, scripts or analytics were added; `next.config.ts` now has an empty `remotePatterns` list.
- Above-the-fold hero images use `priority`; below-the-fold images lazy-load by default.
- Fonts are self-hosted by `next/font/google` with `display: swap` (subset `latin`).
- Videos use `preload="metadata"` and never autoplay.
- No Lighthouse or bundle-size benchmark was run for this pass; no speedup is claimed.

## 10. Real test results (this pass, production build)

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | exit 0 |
| ESLint | `npm run lint` | exit 0, no warnings |
| Foundation tests | `npm run test:foundation` | 136 tests, 118 pass, 18 skipped, 0 fail, exit 0 |
| Production build | `npm run build` | exit 0, 29 routes compiled/generated. Build log shows expected `[journal] Failed to load published posts` (Supabase `ECONNREFUSED`) which is caught. |
| Route HTTP status | `curl` against `next start` on 127.0.0.1:3001 | 200 for `/`, `/projects`, `/projects/commercial-complex-chitlapakkam`, `/projects/gopal-house-east-tambaram`, `/about`, `/founder-journey`, `/journal`, `/contact`, `/admin/login`; `GET /api/enquiries` → 405 (method not allowed, expected) |
| Static media | `curl` | 200 `image/jpeg` and `video/mp4` for the sample assets |
| Not-found routes | `curl` + browser | `/projects/not-a-real-slug` and `/journal/not-a-real-post` render the custom 404 page (title "Article not found" for the journal), but return **HTTP 200** (see blockers) |
| Browser | production server in the preview browser (1440×1000, 390×844) | Fonts applied (Cormorant Garamond h1, Manrope body); 0 broken images on every checked route; no Unsplash in rendered HTML; no horizontal overflow; contact page has no hours text; empty enquiry submit produces 5 validation errors with `aria-invalid`; mobile menu opens with 7 entries; document preview dialog opens with title, note and Original link; company work profile shows cover, related works (4 images) and enquiry form (8 inputs); project detail DB unavailable → company work profile works |
| Console | preview console log | No errors. Only Next.js preload warnings (`link preload but not used within a few seconds`). |

Not verified (blocked): successful enquiry submission, DB project/journal rendering with live data, admin screens, real Supabase auth. Supabase is unreachable from this machine (`.env.local` URL returns curl status 000; server logs `ECONNREFUSED 127.0.0.1:443`).

## 11. Screenshots

All in `docs/redesign-v2/screenshots/` (1440×1000 unless noted):

| File | Route / state |
| --- | --- |
| `home-desktop.png` | `/` hero |
| `projects-desktop.png` | `/projects` hero |
| `projects-archive-desktop.png` | `/projects` company work archive |
| `project-work-desktop.png` | `/projects/commercial-complex-chitlapakkam` hero and cover |
| `about-desktop.png` | `/about` hero |
| `founder-journey-desktop.png` | `/founder-journey` hero |
| `journal-desktop.png` | `/journal` hero and founder feature |
| `contact-desktop.png` | `/contact` hero and form start |
| `home-mobile.png` | `/` at 390×844 |
| `home-mobile-menu.png` | `/` mobile menu open at 390×844 |

## 12. Git info

- Branch: `feature/editorial-luxury-redesign-v2` (no push, no deploy, `main` untouched).
- The redesign is committed in one commit on this branch together with these docs, the screenshots and `public/viruksham-asset/`. Run `git log -1 --stat` to see it.
- Pre-existing unrelated changes were left unstaged and uncommitted: `docs/execution/evidence/notification-execution.json`, `supabase/.gitignore`, `supabase/config.toml`, `public/images/`.
- Previous production preview URL and Vercel settings were not changed.

## 13. Blockers and follow-ups

1. **Supabase unreachable locally** — DB projects, published journal posts, successful enquiry submission and admin flows could not be verified. The public site degrades gracefully; verify against a reachable Supabase project before release.
2. **HTTP 200 on not-found routes** — the custom 404 renders, but `/projects/<unknown>` and `/journal/<unknown>` return status 200. This comes from streaming with `app/(site)/loading.tsx` + `notFound()`; confirm on the host and consider `export const dynamic = "force-dynamic"` or route-level handling if SEO requires a true 404 status.
3. **Missing company inputs** — no approved founder portrait or bio, team profiles, project photos beyond the 7 visualisations, per-project specifications/prices/status, video posters, or confirmed video-to-project links. Add these to the manifest and project profiles when available.
4. **Brochure claims** — Oonjal Vinayagar Nagar and Selva Vinayagar Nagar brochures carry pricing/offers; confirm with the company before promoting any of those details.
5. **Next.js security upgrade** — dev tooling reported Next.js 16.4.3 has a known vulnerability and 16.5.3 is available. Not upgraded in this task.
6. **Lighthouse / performance measurement** — not rerun after the redesign; run before release if scores are needed.
7. **Duplicate media** — `public/images/viruksham/*` duplicates launch photos and is unused; remove or keep as decided by the team.
