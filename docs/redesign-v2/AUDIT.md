# Viruksham Estates — Redesign Audit (Editorial Luxury v2)

Date: 20 December 2026
Branch: `feature/editorial-luxury-redesign-v2`
Scope: public marketing site (`app/(site)`, shared layout, sections). Admin, API routes, Supabase clients, auth, middleware and database migrations are unchanged.

## 1. What existed before the redesign

| Area | Finding |
| --- | --- |
| Visual system | Mixed accent palette. Lime (`#a8cf24` / `#b7d96a`) sat next to forest green and bronze with no consistent token set. Heading, eyebrow and button styles were duplicated across components. |
| Typography | System sans with a serif only in a few places. No editorial display face. |
| Homepage | Long stack of overlapping sections: Hero, TrustStrip, ArchitecturalShowcase (generic 3D block), BrandIntroduction, ConsideredStory, Journey, FeaturedProjects, WhyViruksham (principles repeated in two blocks), JournalPreview, FinalCta. Several sections repeated the same message. |
| Imagery | Third-party Unsplash photos in heroes, project cards and showcase blocks. Real company assets under `public/viruksham-asset/` were not used publicly. `next.config.ts` allowed `images.unsplash.com`. |
| Projects | Published-project grid only. All 7 company works from `Construction Site Photos` had no public page, even though the files name the project and location. |
| Project detail | Generic profile with empty gallery placeholder for every project; no company work profile fallback. |
| About | Hero used Unsplash. Values, journey and leadership sections overlapped. |
| Founder's Journey | Page used Unsplash imagery and did not show the supplied roadmap in a clear editorial timeline. |
| Journal | Empty state when Supabase returned no posts. No founder-story feature. |
| Contact | Claimed opening hours that were not in the supplied company facts. Form styling was inconsistent. |
| Header / Footer | Five links (no Founder's Journey), basic mobile menu, no active state. |
| Components | `ProjectFilters`, `ProjectCard`, `ProjectMedia`, `CompanyMediaShowcase`, `EnquiryForm`, UI primitives used a mix of legacy and ad-hoc styles. |
| Media data | Image and video metadata lived only in filenames and `docs/media/asset-integration.md`; no typed manifest. |

## 2. Risks found in the supplied media

| Asset group | Risk | Handling |
| --- | --- | --- |
| `Construction Site Photos/*` (7 files) | These are CGI architectural visualisations, not site photographs. | Labelled "Architectural visualisation" on every card, hero, profile and alt text. |
| `Layout Sketch & Broucher/*` (3 files) | Brochures include promotional claims, pricing and phone numbers that are not verified facts. | Shown only as documents with a verification note. None of the claims are repeated as site copy. |
| `Site Launch Videos/*` (2 files) | The project shown is not confirmed. | Presented only as company site-launch footage. Not linked to any project. |
| `Site Launch Photos/*` (5 files) | Project, date and attendee identities are not confirmed. | Presented as documentary photographs. Not linked to any project or person. |
| All videos | No verified poster stills supplied. | Native `<video preload="metadata">` with controls; no invented poster. |

## 3. Constraints that the redesign keeps

- Routing: `/`, `/projects`, `/projects/[slug]`, `/about`, `/founder-journey`, `/journal`, `/journal/[slug]`, `/contact`, `/admin/*`, `/api/*`.
- Database projects still take priority over company work profiles at `/projects/[slug]`.
- Enquiry API contract is unchanged. Enquiries for company works pass a general enquiry with `interestLabel` so the existing validation (published DB project slug for PROJECT enquiries) stays valid.
- Supabase server/client helpers, auth and admin code are untouched.
- Original green tree logo is kept (its lime tones stay inside the artwork only). Page accents use forest, ivory, charcoal, bronze and champagne.
- No invented dates, prices, stats, bios, awards or testimonials.
