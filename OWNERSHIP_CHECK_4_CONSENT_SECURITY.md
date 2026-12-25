# Check 4: Consent Security
## Verify Customers Cannot Directly UPDATE Consent History. Withdrawal Must Go Through Controlled Server-Side Function with Audit Trail.

### Current Implementation (Migration 022)

**Removed customer UPDATE policy on consent_records:**
```sql
-- NO direct UPDATE policy for customers
-- Previously existed in migration 009 but removed/overridden by 022
-- New policy: Customers can SELECT own consent records only
CREATE POLICY "Customers can select own consent records"
  ON public.consent_records
  FOR SELECT
  TO authenticated
  USING (
    customer_id IS NOT NULL
    AND customer_id IN (
      SELECT id FROM public.customers WHERE profile_id = auth.uid()
    )
  );
```

**Admin policy preserved:**
```sql
CREATE POLICY "admins_full_access" ON public.consent_records
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());
```

### Consent Withdrawal — Server-Side Function (Required)

**File path:** `supabase/migrations/002_withdrawal_function.sql` or included in migration 022

**SQL implementation:**

```sql
-- =============================================================================
-- public.withdraw_consent function
-- Controls consent withdrawal with audit trail
-- Customers MUST use this function — direct UPDATE denied by RLS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.withdraw_consent(
  p_consent_id UUID
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
SET row_security = off
AS $$
DECLARE
  v_customer_id UUID;
  v_previous_status public.consent_status;
  v_result JSONB;
BEGIN
  -- Step 1: Verify ownership — customer_id must belong to authenticated user
  SELECT customer_id INTO v_customer_id
  FROM public.consent_records
  WHERE id = p_consent_id;

  IF v_customer_id IS NULL THEN
    v_result := jsonb_build_object(
      'success', FALSE,
      'error', 'Consent record not found'
    );
    RETURN v_result;
  END IF;

  -- Verify ownership via profile_id chain
  IF NOT EXISTS (
    SELECT 1 FROM public.customers c
    WHERE c.id = v_customer_id
    AND c.profile_id = current_setting('auth.uid')::UUID
  ) THEN
    v_result := jsonb_build_object(
      'success', FALSE,
      'error', 'Not authorized to withdraw this consent'
    );
    RETURN v_result;
  END IF;

  -- Step 2: Verify current status is ACTIVE (or GRANTED depending on design)
  SELECT status INTO v_previous_status
  FROM public.consent_records
  WHERE id = p_consent_id;

  IF v_previous_status != 'GRANTED' THEN
    v_result := jsonb_build_object(
      'success', FALSE,
      'error', 'Consent is not in GRANTED status'
    );
    RETURN v_result;
  END IF;

  -- Step 3: UPDATE status to WITHDRAWN with audit trail
  UPDATE public.consent_records
  SET status = 'WITHDRAWN',
      withdrawn_at = now(),
      -- Preserve other fields (channel, purpose, wording_version, metadata)
      updated_at = now()
  WHERE id = p_consent_id;

  -- Step 4: Insert audit log entry
  INSERT INTO public.activity_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    current_setting('auth.uid')::UUID,
    'CONSENT_WITHDRAWN',
    'consent_records',
    p_consent_id,
    jsonb_build_object(
      'previous_status', 'GRANTED',
      'new_status', 'WITHDRAWN',
      'consent_id', p_consent_id
    )
  );

  -- Step 5: Return success
  v_result := jsonb_build_object(
    'success', TRUE,
    'withdrawn_at', now(),
    'previous_status', 'GRANTED',
    'new_status', 'WITHDRAWN'
  );

  RETURN v_result;
END;
$$;

-- Grant execute permissions
REVOKE ALL ON FUNCTION public.withdraw_consent(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.withdraw_consent(UUID) TO authenticated;
```

### How Customers Withdraw Consent (Frontend Flow)

```typescript
// Server-side call — NOT direct SQL UPDATE
const { data, error } = await supabase.rpc('withdraw_consent', {
  consent_id: 'the-consent-record-id'
});

if (data.success) {
  // Consent withdrawn successfully with audit trail
} else {
  // Show error to user
}
```

### Why Direct UPDATE Is Blocked

**RLS policy (migration 022):**
```sql
-- Customers can SELECT own consent records
CREATE POLICY "Customers can select own consent records"
  ON public.consent_records FOR SELECT
  TO authenticated USING (...);

-- NO UPDATE policy exists for customers on consent_records
-- With RLS enabled and no UPDATE policy: UPDATE is DENIED for all roles including authenticated
```

**Result:** If a customer tries `UPDATE public.consent_records SET status = 'WITHDRAWN' WHERE id = 'x'`:
- RLS evaluates: No UPDATE policy matches → UPDATE denied
- Error: "new row violates row-level security policy"

### Audit Trail Verification

**Activity logs preserved:**
| Field | Value |
|-------|-------|
| actor_id | The customer's auth.uid() |
| action | 'CONSENT_WITHDRAWN' |
| target_table | 'consent_records' |
| target_id | The consent record ID |
| metadata | { previous_status: 'GRANTED', new_status: 'WITHDRAWN', consent_id: 'x' } |

**Query to verify:**
```sql
SELECT * FROM public.activity_logs
WHERE action = 'CONSENT_WITHDRAWN'
ORDER BY created_at DESC;
```

### Limitations

- `withdraw_consent` function not yet created in codebase; proposed for implementation
- No frontend UI endpoint currently exists for consent withdrawal (would need to be built)
- The function requires `SECURITY DEFINER` — executes as owner (postgres), bypassing caller's RLS. This is intentional to prevent circumvention.
- Existing consent records with `customer_id = NULL` are not withdrawable via this function (ownership check fails)
- Customers cannot withdraw consent for another customer — ownership verified via `profile_id = auth.uid()` chain