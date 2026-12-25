# Relationship-Level Review — Customer Ownership Model
## Phase 5 Customer Portal — Pre-Migration Analysis

## 1. Actual Schema Summary (from migrations 001–017)

### profiles (migration 002)
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, FK → auth.users(id) ON DELETE CASCADE |
| email | TEXT | NOT NULL, UNIQUE |
| full_name | TEXT | NOT NULL |
| role | TEXT | NOT NULL, DEFAULT 'admin', CHECK (role IN ('admin', 'superadmin')) |
| avatar_url | TEXT | nullable |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

**Key fact:** `profiles.id = auth.users.id` (FK enforces this).

### customers (migration 005)
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| full_name | TEXT | NOT NULL |
| email | TEXT | nullable |
| phone | TEXT | NOT NULL, UNIQUE |
| notes | TEXT | nullable |
| source_enquiry_id | UUID | FK → enquiries(id) ON DELETE SET NULL |
| created_by | UUID | FK → profiles(id) ON DELETE SET NULL |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

**Key facts:**
- `customers.id` is a random UUID — NO FK to auth.users or profiles
- `customers.created_by` references `profiles(id)` — this is an AUDIT field, not ownership
- **No `profile_id` or `auth_user_id` column exists** — no explicit customer-account relationship

### enquiries (migration 004 + 008)
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| name, email, phone, message | TEXT | NOT NULL |
| project_slug | TEXT | nullable |
| project_id | UUID | FK → projects(id) ON DELETE SET NULL |
| construction_service_id | UUID | FK → construction_services(id) ON DELETE SET NULL |
| enquiry_type | enquiry_type | NOT NULL |
| preferred_contact | preferred_contact | NOT NULL |
| consent | BOOLEAN | NOT NULL, CHECK (consent = true) |
| status | enquiry_status | NOT NULL, DEFAULT 'NEW' |
| priority | TEXT | NOT NULL, DEFAULT 'NORMAL' |
| assigned_to | UUID | FK → profiles(id) ON DELETE SET NULL |
| source | TEXT | NOT NULL, DEFAULT 'WEBSITE' |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

**Key fact:** No `customer_id` column — enquiries cannot be linked to customer accounts.

### site_visits (migration 005)
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| customer_id | UUID | NOT NULL, FK → customers(id) ON DELETE CASCADE |
| project_id | UUID | FK → projects(id) ON DELETE SET NULL |
| scheduled_at | TIMESTAMPTZ | NOT NULL |
| assigned_to | UUID | FK → profiles(id) ON DELETE SET NULL |
| status | visit_status | NOT NULL, DEFAULT 'SCHEDULED' |
| feedback | TEXT | nullable |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

**Key fact:** `site_visits.customer_id` → `customers.id` (NOT directly to auth.users).

### consent_records (migration 009)
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| customer_id | UUID | FK → customers(id) ON DELETE SET NULL (nullable) |
| enquiry_id | UUID | FK → enquiries(id) ON DELETE SET NULL (nullable) |
| channel | consent_channel | NOT NULL |
| purpose | consent_purpose | NOT NULL |
| status | consent_status | NOT NULL |
| granted_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |
| withdrawn_at | TIMESTAMPTZ | nullable |
| source | TEXT | NOT NULL |
| wording_version | TEXT | NOT NULL, DEFAULT 'v1.0' |
| metadata | JSONB | nullable |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

**Key facts:**
- `customer_id` is nullable
- `created_by` does NOT exist on this table
- Existing RLS policy `own_consent` uses `c.created_by = auth.uid()` — **WRONG** (created_by is an admin audit field)

### notification_jobs (migration 008 + 015)
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() |
| event_key | TEXT | NOT NULL, UNIQUE |
| recipient_id | UUID | NOT NULL, FK → profiles(id) ON DELETE CASCADE |
| category | TEXT | NOT NULL |
| title, body | TEXT | NOT NULL |
| action_url | TEXT | NOT NULL, CHECK (action_url LIKE '/admin/%') |
| priority | TEXT | NOT NULL, DEFAULT 'NORMAL' |
| due_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |
| status | TEXT | NOT NULL, DEFAULT 'PENDING' |
| attempts | INTEGER | NOT NULL, DEFAULT 0 |
| last_error | TEXT | nullable |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |
| delivered_at | TIMESTAMPTZ | nullable |
| (plus extended columns from migration 015) | | |

**FK verification:** `recipient_id` → `public.profiles(id)` ON DELETE CASCADE ✓

**Key fact:** For self-registered customers, `profiles.id = auth.uid()`, so `recipient_id = auth.uid()` correctly identifies owned notification jobs.

### notification_preferences (migration 008)
| Column | Type | Constraints |
|--------|------|-------------|
| user_id | UUID | PK, FK → profiles(id) ON DELETE CASCADE |
| in_app | BOOLEAN | NOT NULL, DEFAULT true |
| timezone | TEXT | NOT NULL, DEFAULT 'Asia/Kolkata' |
| daily_summary | BOOLEAN | NOT NULL, DEFAULT true |
| weekly_summary | BOOLEAN | NOT NULL, DEFAULT true |
| summary_hour | INTEGER | NOT NULL, DEFAULT 9, CHECK (0–23) |
| sla_hours | INTEGER | NOT NULL, DEFAULT 24, CHECK (1–168) |

**Key fact:** `own_preferences` RLS policy requires `is_admin()` — customers cannot manage notification preferences. This is intentional (admin-only operational feature).

### notification_jobs RLS (migration 008)
- `admin_read` policy: SELECT for admins only
- No customer-facing policy exists
- Table grants: SELECT to authenticated (from migration 008 hardening block)

## 2. Ownership Relationship Analysis

### Current State: No Explicit Customer-Account Relationship

```
auth.users.id ──FK──→ profiles.id ──?──→ customers.id (NO FK)
                                           ↑
                                    created_by (audit only)
```

There is NO column on `customers` that links it to `profiles` or `auth.users`. The only connection is `created_by`, which records which admin created the customer record.

### Required Design: Explicit `profile_id` Relationship

```
auth.users.id ──FK──→ profiles.id ──FK──→ customers.profile_id
                                           ↑
                                    customers.id (PK, random UUID)
```

Add `profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL` to `customers`.

**Ownership chain:**
1. `auth.uid()` → `profiles.id` (FK from profiles to auth.users)
2. `profiles.id` → `customers.profile_id` (new FK)
3. `customers.id` → related records (enquiries.customer_id, site_visits.customer_id, consent_records.customer_id)

### Ownership Rules

| Scenario | customers.id | customers.profile_id | customers.created_by | RLS Access |
|----------|-------------|---------------------|---------------------|------------|
| Self-registered customer | = auth.uid() | = auth.uid() | = auth.uid() (audit) | profile_id = auth.uid() ✓ |
| Admin-created customer | random UUID | NULL | admin profile id | No access until linked |
| Admin-linked customer | random UUID | customer auth uid | admin profile id | profile_id = auth.uid() ✓ |

### Key Principle
- **`profile_id` is the ONLY ownership proof** for customer RLS
- **`created_by` is an audit field** — never used in RLS policies
- **`customers.id` is a surrogate PK** — used for FK relationships, not ownership
- **`auth.uid()` is the server-derived identity** — never trusted from client input

## 3. Migration Review Against Actual Schema

### Migration 018: Customer Portal RLS (REVISED)

**Schema changes required:**
1. Add `profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL` to `customers`
2. Create index on `customers.profile_id`
3. Add 'customer' to `profiles.role` CHECK constraint
4. Update `prevent_role_self_elevation()` trigger to handle 'customer' role
5. Create RLS policies for profiles and customers

**RLS policies (corrected):**
- `profiles`: SELECT/UPDATE where `id = auth.uid()` (customer reads/updates own profile)
- `customers`: SELECT/UPDATE where `profile_id = auth.uid()` (customer accesses via explicit link)

**Admin access preserved:** All existing `is_admin()` policies remain intact.

### Migration 019: Enquiry Customer Linkage (REVISED)

**Schema changes required:**
1. Add `customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL` to `enquiries`
2. Create index on `enquiries.customer_id`

**RLS policies (corrected):**
- SELECT: `customer_id IS NOT NULL AND customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid())`
- INSERT: `consent = true AND (customer_id IS NULL OR customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid()))`

**Server-side enforcement:** The application API must derive `customer_id` from the authenticated session:
```typescript
// Server-side only (never trust client input)
const { data: customer } = await supabase
  .from('customers')
  .select('id')
  .eq('profile_id', user.id)
  .single();
const customerId = customer?.id || null;
```

### Migration 020: Site Visit Customer RLS (REVISED)

**No schema changes required** (site_visits.customer_id already exists).

**RLS policies (corrected):**
- SELECT: `EXISTS (SELECT 1 FROM public.customers c WHERE c.id = site_visits.customer_id AND c.profile_id = auth.uid())`
- INSERT: Same ownership check + `status = 'SCHEDULED'`
- **NO UPDATE policy for customers** — reschedule/cancel via controlled server function
- **NO DELETE policy for customers**

### Migration 021: Project Customer Access

**No schema changes required.** Existing public policies verified intact.

### Migration 022: Consent Customer RLS (REVISED)

**No schema changes required** (consent_records.customer_id already exists, nullable).

**RLS policies (corrected):**
- SELECT: `customer_id IS NOT NULL AND customer_id IN (SELECT id FROM public.customers WHERE profile_id = auth.uid())`
- INSERT: Same ownership check
- **NO UPDATE policy for customers** — withdrawal via controlled server function
- **NO DELETE policy for customers**

**notification_jobs RLS (NEW policy):**
- SELECT: `recipient_id = auth.uid()` (customer reads own notification jobs)
- Existing `admin_read` policy preserved (admins read all)

**FK verification:** `notification_jobs.recipient_id` → `public.profiles(id)` ON DELETE CASCADE ✓

## 4. Complete Policy Matrix

### profiles
| Operation | Admin | Customer | Anon |
|-----------|-------|----------|------|
| SELECT | is_admin() | id = auth.uid() | denied |
| INSERT | is_admin() | trigger-controlled (self only) | denied |
| UPDATE | is_admin() + role check | id = auth.uid() (non-role fields) | denied |
| DELETE | is_admin() | denied | denied |

### customers
| Operation | Admin | Customer | Anon |
|-----------|-------|----------|------|
| SELECT | is_admin() | profile_id = auth.uid() | denied |
| INSERT | is_admin() | denied (server-side only) | denied |
| UPDATE | is_admin() | profile_id = auth.uid() (permitted fields) | denied |
| DELETE | is_admin() | denied | denied |

### enquiries
| Operation | Admin | Customer | Anon |
|-----------|-------|----------|------|
| SELECT | is_admin() | customer_id IN (owned customers) | denied |
| INSERT | is_admin() | consent + status NEW + customer_id owned or NULL | consent = true |
| UPDATE | is_admin() | denied | denied |
| DELETE | is_admin() | denied | denied |

### site_visits
| Operation | Admin | Customer | Anon |
|-----------|-------|----------|------|
| SELECT | is_admin() | customer_id owned by profile_id | denied |
| INSERT | is_admin() | customer_id owned + status SCHEDULED | denied |
| UPDATE | is_admin() | denied (server function only) | denied |
| DELETE | is_admin() | denied | denied |

### consent_records
| Operation | Admin | Customer | Anon |
|-----------|-------|----------|------|
| SELECT | is_admin() | customer_id owned by profile_id | denied |
| INSERT | is_admin() | customer_id owned by profile_id | denied |
| UPDATE | is_admin() | denied (server function only) | denied |
| DELETE | is_admin() | denied | denied |

### notification_jobs
| Operation | Admin | Customer | Anon |
|-----------|-------|----------|------|
| SELECT | is_admin() | recipient_id = auth.uid() | denied |
| INSERT | service_role only | denied | denied |
| UPDATE | service_role only | denied | denied |
| DELETE | service_role only | denied | denied |

## 5. Server-Side Enforcement Requirements

### Registration Flow (M1)
```typescript
// Server-side only — never trust client input
const { data: authUser } = await supabase.auth.signUp({ email, password });

// Create profile
await supabase.from('profiles').insert({
  id: authUser.user.id,
  email,
  full_name: name,
  role: 'customer',
});

// Create customer record with explicit profile_id
await supabase.from('customers').insert({
  id: authUser.user.id,        // self-registered: id = auth.uid()
  full_name: name,
  email,
  phone: normalizedPhone,
  profile_id: authUser.user.id, // explicit ownership link
  created_by: authUser.user.id, // audit: who created it
});
```

### Enquiry Submission (M3)
```typescript
// Server-side: derive customer_id from authenticated session
let customerId: string | null = null;
if (user) {
  const { data: customer } = await supabase
    .from('customers')
    .select('id')
    .eq('profile_id', user.id)
    .single();
  customerId = customer?.id || null;
}

// Insert enquiry with server-derived customer_id
await supabase.from('enquiries').insert({
  name, email, phone, message,
  enquiry_type, preferred_contact,
  consent: true,
  customer_id: customerId, // server-derived, never from client
});
```

### Consent Withdrawal (M6)
```typescript
// Server-side function — not direct UPDATE
// public.withdraw_consent(consent_id uuid) RETURNS boolean
// 1. Verify customer ownership: customer_id IN (SELECT id FROM customers WHERE profile_id = auth.uid())
// 2. Verify status = 'ACTIVE'
// 3. UPDATE status = 'WITHDRAWN', withdrawn_at = now()
// 4. INSERT activity_logs entry
// 5. Return success
```

## 6. Two-Customer Isolation Test Plan

### Test Accounts Required
- Customer A: self-registered (profile_id = auth.uid()_A)
- Customer B: self-registered (profile_id = auth.uid()_B)
- Admin: existing admin account

### Test Cases

#### TC-01: Customer A reads own profile
- **Action:** SELECT profiles WHERE auth = A
- **Expected:** 1 row (Customer A's profile)
- **Fail if:** 0 rows or >1 rows

#### TC-02: Customer B reads Customer A's profile
- **Action:** SELECT profiles WHERE id = A's profile id, auth = B
- **Expected:** 0 rows (blocked)
- **Fail if:** 1 row (ownership leak)

#### TC-03: Customer A reads own customer record
- **Action:** SELECT customers WHERE auth = A
- **Expected:** 1 row
- **Fail if:** 0 or >1

#### TC-04: Customer B reads Customer A's customer record
- **Action:** SELECT customers WHERE id = A's customer id, auth = B
- **Expected:** 0 rows (blocked)
- **Fail if:** 1 row (created_by confusion)

#### TC-05: Customer A creates enquiry with own customer_id
- **Action:** INSERT enquiry with customer_id = A's customer id, auth = A
- **Expected:** Success
- **Fail if:** RLS rejects

#### TC-06: Customer A creates enquiry with Customer B's customer_id
- **Action:** INSERT enquiry with customer_id = B's customer id, auth = A
- **Expected:** RLS rejects (WITH CHECK fails)
- **Fail if:** Insert succeeds

#### TC-07: Customer A reads own enquiries
- **Action:** SELECT enquiries WHERE auth = A
- **Expected:** >= 1 (own enquiries visible)
- **Fail if:** 0 (should see own)

#### TC-08: Customer B reads Customer A's enquiries
- **Action:** SELECT enquiries WHERE auth = B
- **Expected:** 0 rows (blocked)
- **Fail if:** >0 (ownership leak)

#### TC-09: Customer A reads own site visits
- **Action:** SELECT site_visits WHERE auth = A
- **Expected:** >= 1
- **Fail if:** 0

#### TC-10: Customer B reads Customer A's site visits
- **Action:** SELECT site_visits WHERE auth = B
- **Expected:** 0 (blocked)
- **Fail if:** >0

#### TC-11: Customer A attempts to update site visit (direct UPDATE)
- **Action:** UPDATE site_visits SET status = 'COMPLETED' WHERE auth = A
- **Expected:** RLS rejects (no UPDATE policy for customers)
- **Fail if:** Update succeeds

#### TC-12: Customer A reads own consent records
- **Action:** SELECT consent_records WHERE auth = A
- **Expected:** >= 1
- **Fail if:** 0

#### TC-13: Customer B reads Customer A's consent records
- **Action:** SELECT consent_records WHERE auth = B
- **Expected:** 0 (blocked)
- **Fail if:** >0

#### TC-14: Customer A attempts to update consent record (direct UPDATE)
- **Action:** UPDATE consent_records SET status = 'WITHDRAWN' WHERE auth = A
- **Expected:** RLS rejects (no UPDATE policy for customers)
- **Fail if:** Update succeeds

#### TC-15: Customer A reads own notification jobs
- **Action:** SELECT notification_jobs WHERE auth = A
- **Expected:** Depends on data (0+)
- **Fail if:** Error (policy should allow)

#### TC-16: Customer B reads Customer A's notification jobs
- **Action:** SELECT notification_jobs WHERE recipient_id = A's profile id, auth = B
- **Expected:** 0 (blocked)
- **Fail if:** >0

#### TC-17: Admin reads all profiles
- **Action:** SELECT profiles WHERE auth = admin
- **Expected:** >= 3 (all test accounts)
- **Fail if:** 0

#### TC-18: Admin reads all customers
- **Action:** SELECT customers WHERE auth = admin
- **Expected:** >= 2
- **Fail if:** 0

#### TC-19: Admin reads all enquiries
- **Action:** SELECT enquiries WHERE auth = admin
- **Expected:** >= 0
- **Fail if:** Error

#### TC-20: Admin creates new customer
- **Action:** INSERT customer WHERE auth = admin
- **Expected:** Success
- **Fail if:** RLS rejects

## 7. Schema Changes Summary

| Migration | Table | Change | Reason |
|-----------|-------|--------|--------|
| 018 | customers | ADD COLUMN profile_id UUID FK → profiles(id) | Explicit customer-account ownership |
| 018 | customers | CREATE INDEX idx_customers_profile_id | Performance for RLS subqueries |
| 018 | profiles | ALTER CHECK constraint (add 'customer') | Allow customer role |
| 018 | profiles | UPDATE trigger (add 'customer' handling) | Role enforcement |
| 019 | enquiries | ADD COLUMN customer_id UUID FK → customers(id) | Link enquiries to customer accounts |
| 019 | enquiries | CREATE INDEX idx_enquiries_customer_id | Performance for RLS subqueries |
| 020 | (none) | RLS policies only | Site visit ownership via customers.profile_id |
| 021 | (none) | No changes | Existing policies verified |
| 022 | (none) | RLS policies only | Consent/notification ownership |

## 8. Backward Compatibility

- `customers.profile_id` is nullable — existing admin-created customers remain accessible only to admins
- `enquiries.customer_id` is nullable — existing enquiries remain accessible only to admins
- All existing FK relationships preserved
- All existing RLS policies preserved (new policies added alongside)
- No data loss from any migration
- `created_by` field retained for audit purposes

## 9. Risks and Mitigations

| Risk | Severity | Mitigation |
|------|----------|------------|
| profile_id not set during registration | HIGH | Server-side enforcement in registration API; RLS blocks access if NULL |
| Admin-created customers inaccessible | MEDIUM | Documented controlled linkage process; admin can set profile_id |
| RLS subquery performance | LOW | Indexes on profile_id and customer_id |
| Policy name conflicts | LOW | All names unique and prefixed consistently |
| Migration idempotency | MEDIUM | IF NOT EXISTS / DROP IF EXISTS used |

## 10. Final Recommendation

**APPROVE migrations 018–022 for staging application** after:
1. Genuine restorable backup created
2. Staging credentials obtained
3. Two-customer JWT RLS test script executed
4. All results documented

The ownership model is now explicit (`profile_id`), unambiguous (never `created_by`), and server-derived (never client-trusted). All customer-facing operations are RLS-protected with proper ownership chains.