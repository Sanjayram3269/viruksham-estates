-- =============================================================================
-- Migration 024: Withdraw Consent Function
-- Viruksham Estates — Phase 5 Customer Portal
-- Depends on: 002_profiles_and_auth.sql, 018_customer_portal_rls.sql, 022_consent_customer_rls.sql
-- =============================================================================

-- ============================================================================
-- public.withdraw_consent()
-- Controlled server-side function for consent withdrawal.
-- PROTECTS consent history from direct customer UPDATE.
-- DERIVES customer identity from authenticated session (profile_id chain).
-- CREATES audit log entry in activity_logs.
--
-- SECURITY:
-- - Uses SELECT ... FOR UPDATE to prevent TOCTOU race conditions.
-- - search_path hardened to pg_catalog, public, pg_temp.
-- - Unauthenticated callers are denied (auth.uid() IS NULL check).
-- - Admin bypass via is_admin(); non-admins must own the consent record.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.withdraw_consent(
  p_consent_id UUID
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
SET row_security = off
AS $$
DECLARE
  v_customer_id UUID;
  v_previous_status TEXT;
  v_result JSONB;
BEGIN
  -- -------------------------------------------------
  -- 1. Fetch consent record with row lock (FOR UPDATE)
  --    This prevents TOCTOU race conditions: concurrent
  --    transactions will block until the lock is released.
  -- -------------------------------------------------
  SELECT customer_id, status INTO v_customer_id, v_previous_status
  FROM public.consent_records
  WHERE id = p_consent_id
  FOR UPDATE;

  -- If consent record not found, return error
  IF v_customer_id IS NULL THEN
    v_result := pg_catalog.jsonb_build_object(
      'success', FALSE,
      'error', 'Consent record not found'
    );
    RETURN v_result;
  END IF;

  -- -------------------------------------------------
  -- 2. Verify authorization: admin can withdraw any consent;
  --    customer can withdraw only their own consent.
  --    Unauthenticated callers are denied.
  -- -------------------------------------------------
  IF auth.uid() IS NULL THEN
    v_result := pg_catalog.jsonb_build_object(
      'success', FALSE,
      'error', 'Authentication required'
    );
    RETURN v_result;
  END IF;

  -- Admin can withdraw any consent record
  IF NOT public.is_admin() THEN
    -- Non-admin: must be the owner of the consent record
    IF NOT EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = v_customer_id
      AND c.profile_id = auth.uid()
    ) THEN
      v_result := pg_catalog.jsonb_build_object(
        'success', FALSE,
        'error', 'Not authorized to withdraw this consent record'
      );
      RETURN v_result;
    END IF;
  END IF;

  -- -------------------------------------------------
  -- 3. Verify current status is GRANTED (cannot withdraw
  --    an already-withdrawn or declined consent)
  -- -------------------------------------------------
  IF v_previous_status != 'GRANTED' THEN
    v_result := pg_catalog.jsonb_build_object(
      'success', FALSE,
      'error', 'Consent is not in GRANTED status'
    );
    RETURN v_result;
  END IF;

  -- -------------------------------------------------
  -- 4. UPDATE consent status to WITHDRAWN with audit trail
  -- -------------------------------------------------
  UPDATE public.consent_records
  SET status = 'WITHDRAWN',
      withdrawn_at = pg_catalog.now(),
      updated_at = pg_catalog.now()
  WHERE id = p_consent_id;

  -- -------------------------------------------------
  -- 5. Insert audit log entry
  -- -------------------------------------------------
  INSERT INTO public.activity_logs (actor_id, action, target_table, target_id, metadata)
  VALUES (
    auth.uid(),
    'CONSENT_WITHDRAWN',
    'consent_records',
    p_consent_id,
    pg_catalog.jsonb_build_object(
      'previous_status', 'GRANTED',
      'new_status', 'WITHDRAWN',
      'consent_id', p_consent_id
    )
  );

  -- -------------------------------------------------
  -- 6. Return success result
  -- -------------------------------------------------
  v_result := pg_catalog.jsonb_build_object(
    'success', TRUE,
    'withdrawn_at', pg_catalog.now(),
    'previous_status', 'GRANTED',
    'new_status', 'WITHDRAWN'
  );

  RETURN v_result;

EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'withdraw_consent failed: %', SQLERRM;
END;
$$;

-- -------------------------------------------------
-- Permissions: only service_role and authenticated (via RPC)
-- -------------------------------------------------
REVOKE ALL ON FUNCTION public.withdraw_consent(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.withdraw_consent(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.withdraw_consent(UUID) TO authenticated;