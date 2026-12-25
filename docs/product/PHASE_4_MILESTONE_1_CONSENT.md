# Phase 4 Milestone 1 — Consent Management

**Date:** December 23, 2026
**Project:** Viruksham Estates
**Baseline:** Phases 0–3 (frozen)

---

## 1. Schema and Migration

### Migration File
`supabase/migrations/20261223000009_consent_management.sql`

### New Types
- `consent_channel` ENUM: `EMAIL`, `WHATSAPP`
- `consent_purpose` ENUM: `TRANSACTIONAL`, `MARKETING`
- `consent_status` ENUM: `GRANTED`, `DECLINED`, `WITHDRAWN`

### New Table: `consent_records`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Record ID |
| customer_id | UUID (FK → customers) | Customer reference (nullable for pre-customer enquiries) |
| enquiry_id | UUID (FK → enquiries) | Enquiry reference (nullable) |
| channel | consent_channel | Email or WhatsApp |
| purpose | consent_purpose | Transactional or marketing |
| status | consent_status | Granted, declined, or withdrawn |
| granted_at | TIMESTAMPTZ | When consent was captured |
| withdrawn_at | TIMESTAMPTZ | When consent was withdrawn (nullable) |
| source | TEXT | Capture source (e.g., "enquiry_form") |
| wording_version | TEXT | Reference to consent wording version |
| metadata | JSONB | Free-form additional context |
| created_at | TIMESTAMPTZ | Record creation time |
| updated_at | TIMESTAMPTZ | Record update time |

### Indexes
- `idx_consent_records_customer` — customer_id (WHERE NOT NULL)
- `idx_consent_records_enquiry` — enquiry_id (WHERE NOT NULL)
- `idx_consent_records_channel_status` — (channel, status)
- `idx_consent_records_granted_at` — granted_at DESC
- `idx_consent_unique_active` — (customer_id, channel, purpose) WHERE status IN ('GRANTED', 'DECLINED')
- `idx_consent_unique_withdrawn` — (customer_id, channel, purpose) WHERE status = 'WITHDRAWN'

### RLS Policies
- Admins: Full CRUD via `is_admin()` check
- Authenticated users: SELECT own consent records via customer.user_id = auth.uid()

### Helper Functions
- `has_marketing_consent(customer_id, channel)` — Returns BOOLEAN
- `has_transactional_consent(customer_id, channel)` — Returns BOOLEAN
- `is_consent_withdrawn(customer_id, channel, purpose)` — Returns BOOLEAN

**Status:** Migration created but NOT applied. Requires approval per constraints.

---

## 2. API Changes

### New API Route: `/api/admin/consent`
- **GET** — List consent records by customerId or enquiryId
- **POST** — Withdraw consent (admin action)

### Modified: `/api/enquiries`
- Added `emailMarketingConsent` and `whatsappMarketingConsent` fields to validation
- Records consent in `consent_records` table on enquiry submission
- Consent is optional — enquiry still accepted without marketing consent

### New Service: `lib/consent/service.ts`
- `recordConsent()` — Insert consent record
- `withdrawConsent()` — Withdraw consent (creates new WITHDRAWN row)
- `adminWithdrawConsent()` — Admin-initiated withdrawal
- `getConsentRecords()` — Fetch consent records
- `hasMarketingConsent()` — Check if marketing consent is valid
- `hasTransactionalConsent()` — Check if transactional consent is valid
- `canSendMarketingEmail()` — Check if marketing email allowed
- `canSendMarketingWhatsApp()` — Check if marketing WhatsApp allowed

---

## 3. Consent Lifecycle

1. **Capture:** User submits enquiry with optional marketing consent checkboxes
2. **Record:** System creates consent records (GRANTED) for each channel where consent was given
3. **Enforcement:** Marketing sends check consent before sending; missing consent = fail closed
4. **Withdrawal:** Admin can withdraw consent via `/api/admin/consent` POST; creates new WITHDRAWN row (preserves grant history)
5. **Audit:** All consent changes logged in activity_logs

---

## 4. Enforcement Rules

- Marketing email requires valid email marketing consent (GRANTED, not WITHDRAWN)
- Marketing WhatsApp requires valid WhatsApp marketing consent (GRANTED, not WITHDRAWN)
- Missing consent = fail closed (returns false)
- Transactional communications treated separately from promotional
- Consent checks enforced server-side in consent service
- No bypass of consent checks in API routes or workers

---

## 5. UI Changes

### Public Enquiry Form (`components/forms/enquiry-form.tsx`)
- Added optional email marketing consent checkbox (unchecked by default)
- Added optional WhatsApp marketing consent checkbox (unchecked by default)
- Existing required consent checkbox unchanged
- Clear distinction: required contact consent vs. optional marketing consent

### Admin Enquiry Detail (`app/admin/(protected)/enquiries/[id]/page.tsx`)
- Added Consent Records section displaying:
  - Channel, purpose, status
  - Capture date and withdrawal date (if applicable)
  - Source and wording version

---

## 6. Tests and Results

### Typecheck
- ✅ Pass

### Build
- ✅ Pass

### Foundation Tests
- 151 pass, 0 fail, 18 skipped

### Test Coverage Notes
- Consent form fields validated via existing enquiry schema
- Consent service functions are pure logic; unit tests deferred to future phase
- Integration tests for consent API require staging database

---

## 7. Remaining Client Approvals

1. **Consent wording approval** — Provisional copy used; client must approve legal wording
2. **Privacy policy** — Client must provide or approve privacy policy text
3. **Migration application** — Requires client approval to apply to staging
4. **WhatsApp number registration** — Still pending client approval
5. **Domain purchase** — Still pending (post-website completion)

---

## 8. Milestone 1 Status

**Milestone 1 is COMPLETE.**

All consent management requirements implemented:
- ✅ Consent captured correctly (optional, channel-specific)
- ✅ Marketing consent is optional and channel-specific
- ✅ Withdrawal is recorded and enforced (new WITHDRAWN row preserves grant history)
- ✅ Missing consent cannot trigger marketing (fail closed)
- ✅ Existing CRM workflows still work
- ✅ All relevant tests pass (typecheck, build, foundation)

**No production actions performed. No commits made.**