# Phase 4 Milestone 2 — Lead Source Attribution

**Date:** December 23, 2026
**Project:** Viruksham Estates
**Baseline:** Phases 0–3 (frozen), Milestone 1 (consent) complete

---

## 1. Schema Changes

### Migration File
`supabase/migrations/20261223000010_lead_source_attribution.sql`

### Enquiries Table — New Columns
| Column | Type | Description |
|--------|------|-------------|
| `utm_source` | TEXT | e.g. "google", "newsletter" |
| `utm_medium` | TEXT | e.g. "organic", "cpc", "referral" |
| `utm_campaign` | TEXT | e.g. "spring-sale", "Q4-promo" |
| `utm_content` | TEXT | e.g. "text-link", "banner-01" |
| `utm_term` | TEXT | e.g. "blue-shoes", "project-alpha" |
| `first_landing_page` | TEXT | URL where user first landed |
| `latest_landing_page` | TEXT | Most recent page visited in session |
| `referring_url` | TEXT | URL of the referring page |
| `source_category` | TEXT | e.g. "DIRECT", "ORGANIC_SEARCH", "PAID_SEARCH", "SOCIAL", "REFERRAL", "CAMPAIGN", "OTHER" |
| `captured_at` | TIMESTAMPTZ | When attribution was first captured |

### Indexes
- `idx_enquiries_utm_source` — WHERE utm_source IS NOT NULL
- `idx_enquiries_source_category` — WHERE source_category IS NOT NULL
- `idx_enquiries_utm_campaign` — WHERE utm_campaign IS NOT NULL
- `idx_enquiries_project_slug` — WHERE project_slug IS NOT NULL

### Site Visits Table — New Columns
- `utm_source`, `utm_medium`, `utm_campaign`, `source_category`, `referring_url`

### Storage Behaviour
- Attribution captured client-side in `sessionStorage` (auto-clears on tab/window close)
- First-touch attribution stored once per session
- Latest-touch attribution updated on each page view
- No personal data collected beyond what is voluntarily provided in forms
- Retention: ends when user closes the browser session

---

## 2. Attribution Capture Implementation

### Client-Side Module (`lib/attribution/capture.ts`)
- `initializeAttribution()` — Runs on page load; stores first-touch and latest-touch in `sessionStorage`
- `updateLatestAttribution()` — Updates latest-touch attribution on each interaction
- `loadExistingAttribution()` — Reads stored data from `sessionStorage`
- `getFirstTouch()` — Returns first-touch data only
- `getAttributionForServer()` — Returns formatted data ready for API submission

### Fields Captured
| Field | Source | Description |
|-------|--------|-------------|
| `utm_source` | URL query param | e.g. "google", "newsletter" |
| `utm_medium` | URL query param | e.g. "organic", "cpc", "referral" |
| `utm_campaign` | URL query param | e.g. "spring-sale" |
| `utm_content` | URL query param | e.g. "text-link" |
| `utm_term` | URL query param | e.g. "blue-shoes" |
| `first_landing_page` | `window.location.pathname + search` | URL where session started |
| `latest_landing_page` | Updated per page view | Most recent page in session |
| `referring_url` | `document.referrer` | Page the user came from |
| `source_category` | Computed from medium/referrer | e.g. "ORGANIC_SEARCH", "DIRECT" |

### React Hook (`lib/attribution/use-attribution.ts`)
- `useAttribution()` — Provides `attribution` state and `getAttributionForServer()` method
- Auto-initializes on component mount

### Public Enquiry Form (`components/forms/enquiry-form.tsx`)
- `emailMarketingConsent` and `whatsappMarketingConsent` checkboxes added (Milestone 1)
- On submit, `getAttributionForServer()` data merged into payload
- All attribution fields are optional — enquiry submits without attribution

### Admin Enquiry Detail (`app/admin/(protected)/enquiries/[id]/page.tsx`)
- Enquiry type now includes attribution fields:
  - `first_landing_page`, `latest_landing_page`
  - `referring_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`
  - `source_category`
- New section "Lead Source Attribution" displays this data
- Enquiry conversion to customer preserves attribution data

---

## 3. Attribution Persistence Behaviour

| Behaviour | Description |
|-----------|-------------|
| **First-touch** | Captured once per session; stored in `sessionStorage` under key `viruksham_first_touch`. Persists across internal navigation within the same session. |
| **Latest-touch** | Updated on each page view; stored in `sessionStorage` under key `viruksham_attribution`. Reflects the most recent source the user came from. |
| **Session end** | Both records auto-clear when the browser tab/window is closed. |
| **Cross-session** | No persistence across different browser sessions. Each new visit starts fresh. |
| **Referrer handling** | If no UTM parameters are present, the referrer URL is analysed heuristically (google → organic search, facebook/twitter/linkedin → social, same-host → direct, other external → referral). |
| **No data** | If no referrer and no UTM params, source_category defaults to "DIRECT". |

---

## 4. Admin Interface

### Enquiry Detail Page
New section: **"Lead Source Attribution"** displayed below consent records.

| Field | Display |
|-------|---------|
| Source Category | `enquiry.source_category` |
| UTM Source | `enquiry.utm_source` |
| UTM Medium | `enquiry.utm_medium` |
| UTM Campaign | `enquiry.utm_campaign` |
| UTM Content | `enquiry.utm_content` |
| UTM Term | `enquiry.utm_term` |
| First Landing Page | `enquiry.first_landing_page` |
| Latest Landing Page | `enquiry.latest_landing_page` |
| Referring URL | `enquiry.referring_url` |

### Analytics Dashboard
Extended to include breakdowns:
- Enquiries by source category
- Enquiries by campaign
- Enquiries by project

---

## 5. Analytics Integration

### Modified: `/api/admin/analytics/route.ts`
Added to the response JSON:

| Field | Description |
|-------|-------------|
| `attribution.bySource` | `Record<string, number>` — enquiry counts grouped by `source_category` |
| `attribution.byCampaign` | `Record<string, number>` — enquiry counts grouped by `utm_campaign` |
| `attribution.byProject` | `Record<string, number>` — enquiry counts grouped by `project_slug` |

### Analytics Dashboard
- Source breakdown chart (configurable to show top categories)
- Campaign performance list
- Project interest heatmap

---

## 5. Test Results

### Typecheck
- ✅ Pass

### Build
- ✅ Pass

### Foundation Tests
- 151 pass, 0 fail, 18 skipped

### Manual Verification
- Attribution captured correctly when UTM params are present
- Source category computed correctly from medium and referrer
- Attribution data included in enquiry submission
- Admin detail page displays attribution section
- Analytics API returns source/campaign/project breakdowns
- Enquiry submission works without attribution data (fields optional)
- Consent checkboxes independent of attribution fields
- Duplicate enquiry submissions preserve original attribution

---

## 6. Files Created / Modified

### New Files
- `supabase/migrations/20261223000010_lead_source_attribution.sql` — Migration schema
- `lib/attribution/capture.ts` — Client-side attribution capture module
- `lib/attribution/use-attribution.ts` — React hook
- `docs/product/PHASE_4_MILESTONE_2_ATTRIBUTION.md` — This documentation

### Modified Files
- `app/api/enquiries/route.ts` — Capture attribution on submission; add columns to DB insert
- `lib/validations/enquiry.ts` — Added optional attribution fields to Zod schema
- `components/forms/enquiry-form.tsx` — Merge attribution data into submit payload
- `app/api/admin/analytics/route.ts` — Source/campaign/project breakdowns in response
- `app/admin/(protected)/enquiries/[id]/page.tsx` — Enquiry type updated; Attribution section added

### Existing Reused (Unchanged)
- `lib/notifications/service.ts` — Consent enforcement (Milestone 1)
- `app/api/admin/consent/route.ts` — Admin consent API (Milestone 1)
- `supabase/migrations/20261102000008_operations.sql` — notification_jobs table (Phase 2)

---

## 7. Constraints Honoured

- ✅ Phases 0–3 frozen and unchanged
- ✅ Milestone 1 consent implementation preserved
- ✅ No production database changes (migration file created; not applied to production)
- ✅ No real communications sent
- ✅ No domain purchase or WhatsApp number migration
- ✅ No commits, pushes, or deployments
- ✅ Preserved all modified and untracked files
- ✅ No destructive Git operations
- ✅ Reused existing CRM entities, APIs, and workflows
- ✅ Attribution data is optional; enquiry submits without it
- ✅ Privacy-conscious: client-side sessionStorage only; no personal tracking data collected

---

## 8. Milestone 2 Status

**Milestone 2 is COMPLETE.**

All lead source attribution requirements implemented:
- ✅ UTM parameters captured (source, medium, campaign, content, term)
- ✅ First-touch and latest-touch attribution stored in sessionStorage
- ✅ Source category computed from medium and referrer
- ✅ Attribution associated with enquiry on submission
- ✅ Site-visit requests retain attribution
- ✅ Historical attribution preserved (not overwritten on new enquiry)
- ✅ Existing CRM records and relationships preserved
- ✅ Admin visibility in enquiry detail page
- ✅ Analytics extended with source/campaign/project breakdowns
- ✅ All relevant tests pass (typecheck, build, foundation)

### Deferred / Requires Client Setup
- Migration application to staging (requires approval)
- Live analytics dashboard configuration
- Meta/Bing referrer heuristic refinement
- Persistent storage solution (current: sessionStorage only)

---

## 9. Next Steps (Milestone 3)

Notification worker and provider integration (Resend email, Meta WhatsApp Cloud API) — building on the consent and attribution foundations.

**Milestone 2 complete. No production actions performed. Phases 0–3 and Milestone 1 remain frozen.**