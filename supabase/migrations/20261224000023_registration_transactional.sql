-- =============================================================================
-- Migration 023: Transactional Customer Registration
-- Viruksham Estates — Phase 5 Customer Portal
-- Depends on: 002_profiles_and_auth.sql, 005_crm.sql, 018_customer_portal_rls.sql
-- =============================================================================

-- ============================================================================
-- public.register_customer()
-- Server-side function for transactional registration.
-- Creates profile AND customer in a single Postgres transaction.
-- ON CONFLICT clauses handle idempotency (safe retry).
--
-- SECURITY:
-- - Eliminates ownership transfer: if phone exists for a DIFFERENT profile,
--   raises an exception instead of overwriting.
-- - profile_id is always derived from p_auth_user_id (never client-supplied).
-- - search_path hardened to pg_catalog, public, pg_temp.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.register_customer(
  p_auth_user_id UUID,
  p_email TEXT,
  p_full_name TEXT,
  p_phone TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
SET row_security = off
AS $$
DECLARE
  v_result JSONB;
BEGIN
  -- -------------------------------------------------
  -- 0. Validate inputs
  -- -------------------------------------------------
  IF p_auth_user_id IS NULL THEN
    RAISE EXCEPTION 'register_customer: p_auth_user_id must not be NULL';
  END IF;
  IF p_email IS NULL OR length(trim(p_email)) = 0 THEN
    RAISE EXCEPTION 'register_customer: p_email must not be empty';
  END IF;
  IF p_full_name IS NULL OR length(trim(p_full_name)) = 0 THEN
    RAISE EXCEPTION 'register_customer: p_full_name must not be empty';
  END IF;
  IF p_phone IS NULL OR length(trim(p_phone)) = 0 THEN
    RAISE EXCEPTION 'register_customer: p_phone must not be empty';
  END IF;

  -- -------------------------------------------------
  -- 0a. Ownership transfer prevention
  --     If the phone number is already registered to a DIFFERENT profile,
  --     raise an exception. An existing customer can never be reassigned
  --     to another authenticated profile without an explicit, authorized
  --     ownership-transfer workflow (which does not exist in this function).
  -- -------------------------------------------------
  IF EXISTS (
    SELECT 1 FROM public.customers
    WHERE phone = p_phone
      AND profile_id IS DISTINCT FROM p_auth_user_id
  ) THEN
    RAISE EXCEPTION 'register_customer: phone number is already registered to another account';
  END IF;

  -- -------------------------------------------------
  -- 1. Insert profile (customer role) — idempotent
  -- -------------------------------------------------
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (p_auth_user_id, p_email, p_full_name, 'customer')
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    updated_at = pg_catalog.now();

  -- -------------------------------------------------
  -- 2. Insert customer record — idempotent
  --    profile_id = p_auth_user_id creates explicit ownership link.
  --    ON CONFLICT (phone) only fires for the SAME profile (ownership
  --    transfer already prevented above).
  -- -------------------------------------------------
  INSERT INTO public.customers (id, profile_id, full_name, email, phone, created_by)
  VALUES (p_auth_user_id, p_auth_user_id, p_full_name, p_email, p_phone, p_auth_user_id)
  ON CONFLICT (phone) DO UPDATE SET
    profile_id = EXCLUDED.profile_id,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    updated_at = pg_catalog.now()
  WHERE public.customers.profile_id = p_auth_user_id;

  -- -------------------------------------------------
  -- 3. Return success result
  -- -------------------------------------------------
  v_result := pg_catalog.jsonb_build_object(
    'success', TRUE,
    'profile_id', p_auth_user_id,
    'customer_id', p_auth_user_id
  );

  RETURN v_result;

EXCEPTION WHEN OTHERS THEN
  -- Transaction rolls back automatically on error.
  -- The caller (API route) should surface the error;
  -- the auth user can retry registration safely.
  RAISE EXCEPTION 'register_customer failed: %', SQLERRM;
END;
$$;

-- -------------------------------------------------
-- Permissions: service_role can execute; anon/authenticated cannot
-- -------------------------------------------------
REVOKE ALL ON FUNCTION public.register_customer(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_customer(UUID, TEXT, TEXT, TEXT) TO service_role;