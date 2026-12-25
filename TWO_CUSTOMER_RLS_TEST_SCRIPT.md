# Two-Customer JWT RLS Isolation Test Script (Updated)
## Execute Once Staging Access and profile_id Model Available

## Prerequisites (setup before running tests)
- Staging Supabase project URL and keys
- Two customer JWT tokens (Customer A, Customer B)
- One admin JWT token
- Supabase JavaScript SDK or curl for API calls
- Database with RLS enabled AND profile_id column on customers table

## Setup
1. Create Supabase accounts:
   - Customer A: email = customer-a@test.invalid
   - Customer B: email = customer-b@test.invalid
   - Admin: email = admin@test.invalid

2. After account creation, confirm the registration code sets:
   - profiles.id = auth.uid()
   - profiles.role = 'customer'
   - customers.id = auth.uid()
   - customers.profile_id = auth.uid()

3. Note the JWT tokens:
   - The sb_publishable_key is common for all
   - Each user gets a unique JWT with `sub` (user ID) and `role` claims
   - Admin JWT should have `role: 'authenticated'` or `role: 'superadmin'`

4. Verify RLS is enabled on all relevant tables
   - profiles, customers, enquiries, site_visits, consent_records, notification_jobs

## Test 1: Customer A Profile Ownership (using profile_id)

### Test 1a: Customer A reads own profile
```bash
curl -s -X GET "$SUPABASE_URL/rest/profiles?select=*" \
  -H "Authorization: Bearer $CUSTOMER_A_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: 1
# If 0 or >1: FAIL
```

### Test 1b: Customer B reads Customer A's profile (should be blocked)
```bash
curl -s -X GET "$SUPABASE_URL/rest/profiles?select=*&id=eq.$CUSTOMER_A_PROFILE_ID" \
  -H "Authorization: Bearer $CUSTOMER_B_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: 0 (blocked by RLS policy: id = auth.uid())
# If 1: FAIL (ownership leak)
```

## Test 2: Customer A Customer Record Ownership (using profile_id)

### Test 2a: Customer A reads own customer record
```bash
curl -s -X GET "$SUPABASE_URL/rest/customers?select=*" \
  -H "Authorization: Bearer $CUSTOMER_A_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: 1
# If 0: FAIL (record missing)
# If >1: FAIL (duplicates)
```

### Test 2b: Customer B reads Customer A's customer record (should be blocked)
```bash
curl -s -X GET "$SUPABASE_URL/rest/customers?select=*&profile_id=eq.$CUSTOMER_A_PROFILE_ID" \
  -H "Authorization: Bearer $CUSTOMER_B_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: 0 (blocked by RLS policy: profile_id = auth.uid())
# If 1: FAIL — `created_by` was used as ownership proof instead of profile_id
```

## Test 3: Enquiry Ownership (via customer_id)

### Test 3a: Ensure an enquiry exists with customer_id = Customer A's customer id

### Test 3b: Customer A reads own enquiries
```bash
curl -s -X GET "$SUPABASE_URL/rest/enquiries?select=*,customer_id" \
  -H "Authorization: Bearer $CUSTOMER_A_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: >= 1 (own enquiries visible)
```

### Test 3c: Customer B reads Customer A's enquiries (should be blocked)
```bash
curl -s -X GET "$SUPABASE_URL/rest/enquiries?select=*,customer_id" \
  -H "Authorization: Bearer $CUSTOMER_B_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: 0 (blocked)
# If >0: FAIL — check RLS policy: customer_id IN (SELECT id FROM customers WHERE profile_id = auth.uid())
```

## Test 4: Site Visit Ownership

### Test 4a: Ensure site visits exist for Customer A (with correct customer_id)

### Test 4b: Customer A reads own site visits
```bash
curl -s -X GET "$SUPABASE_URL/rest/site_visits?select=*" \
  -H "Authorization: Bearer $CUSTOMER_A_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: >= 1
```

### Test 4c: Customer B reads Customer A's site visits (should be blocked)
```bash
curl -s -X GET "$SUPABASE_URL/rest/site_visits?select=*" \
  -H "Authorization: Bearer $CUSTOMER_B_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: 0 (blocked)
```

## Test 5: Consent Ownership

### Test 5a: Ensure consent records exist for Customer A

### Test 5b: Customer A reads own consent records
```bash
curl -s -X GET "$SUPABASE_URL/rest/consent_records?select=*,customer_id" \
  -H "Authorization: Bearer $CUSTOMER_A_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: >= 1
```

### Test 5c: Customer B reads Customer A's consent records (should be blocked)
```bash
curl -s -X GET "$SUPABASE_URL/rest/consent_records?select=*,customer_id" \
  -H "Authorization: Bearer $CUSTOMER_B_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: 0 (blocked)
```

## Test 6: Admin Regression Tests

### Test 6a: Admin reads all profiles
```bash
curl -s -X GET "$SUPABASE_URL/rest/profiles?select=*" \
  -H "Authorization: Bearer $ADMIN_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: >= 3 (all test accounts)
# If 0: FAIL
```

### Test 6b: Admin reads all customers
```bash
curl -s -X GET "$SUPABASE_URL/rest/customers?select=*" \
  -H "Authorization: Bearer $ADMIN_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: >= 2
# If 0: FAIL
```

### Test 6c: Admin reads all enquiries
```bash
curl -s -X GET "$SUPABASE_URL/rest/enquiries?select=*" \
  -H "Authorization: Bearer $ADMIN_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: >= 0
# If < 0: FAIL
```

### Test 6d: Admin creates new records (should always work)
```bash
# Admin CREATE customer
curl -s -X POST "$SUPABASE_URL/rest/customers" \
  -H "Authorization: Bearer $ADMIN_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  -d '{"full_name":"Test Customer","email":"test@test.invalid","phone":"+91 98765 43210"}' \
  | jq '.data'

# Expected: Created successfully
```

## Test 7: Cross-Customer Data Access (All Categories)

For each data category, verify:
1. Customer A cannot read Customer B's data ✅
2. Customer B cannot read Customer A's data ✅
3. Admin can read all data ✅

Data categories:
- profiles (SELECT)
- customers (SELECT)
- enquiries (SELECT, INSERT with NULL customer_id)
- site_visits (SELECT)
- consent_records (SELECT)
- notification_jobs (SELECT)

## Test 8: Notification Jobs Recipient Verification

### Test 7a: Verify recipient_id FK relationship
```bash
# Check the FK definition
curl -s "$SUPABASE_URL/rest/_supabase/metadata/foreign_keys?table=notification_jobs" \
  -H "apikey: $PUBLISHABLE_KEY" | jq '.'

# Expected: recipient_id references profiles(id)
```

### Test 7b: Customer reads own notification jobs
```bash
curl -s -X GET "$SUPABASE_URL/rest/notification_jobs?select=*" \
  -H "Authorization: Bearer $CUSTOMER_A_JWT" \
  -H "apikey: $PUBLISHABLE_KEY" \
  | jq '.data | length'

# Expected: Depends on how many jobs have recipient_id = Customer A's profile ID
```

## Test 9: Lint, Typecheck, Build (Post-Migration)
```bash
npm run typecheck   # must pass
npm run build       # must pass
node --test tests/phase4-blocker-resolution.test.mjs  # 21/21 pass
node --test tests/schema-integration.test.mjs  # 79/94 pass (15 skips)
```

## Test 10: Fail Conditions (Document What Should NOT Happen)
- Customer A UPDATEs Customer B's profile → MUST FAIL
- Customer B INSERTs enquiry with Customer A's customer_id → MUST FAIL (RLS WITH CHECK)
- Customer A UPDATEs another customer's consent record → MUST FAIL (no direct UPDATE policy)
- Customer A DELETEs another customer's site visit → MUST FAIL
- Admin CAN read/delete any record → MUST PASS

## Test Evidence Documentation

For each test:
1. Record the exact curl command used
2. Record the full HTTP response (headers + body)
3. Record the jq filter results
4. Mark PASS / FAIL / NOT EXECUTED
5. Note any error messages

## Test Execution Order

1. Setup accounts and JWT tokens
2. Enable RLS on all tables
3. Run Tests 1-5 (ownership isolation)
4. Run Tests 6-7 (admin regression + notification verification)
5. Run Tests 8-10 (build and verification)
6. Compile all results into test evidence document
7. Document any failures with exact error messages

## Notes for Test Administrators

- If a test cannot be executed due to missing JWT tokens or RLS configuration, mark as `NOT EXECUTED`
- Do not claim a test passed if it was not actually run
- Record the exact Supabase version and RLS state at test time
- Keep JWT tokens secure — do not commit to repository
- The `auth.uid()` value in PostgreSQL will match the JWT `sub` claim
- The `profile_id` value must match `auth.uid()` for self-registered customers