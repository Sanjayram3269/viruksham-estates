-- =============================================================================
-- Migration 026: Fix is_consent_withdrawn ambiguous column reference
-- Viruksham Estates — Final Phase 0–5 Closure Sprint
-- Depends on: 20261223000009_consent_management.sql,
--             20261223000017_consent_search_path_hardening.sql
-- =============================================================================
-- Problem: public.is_consent_withdrawn() declared a PL/pgSQL variable named
-- `status`, which clashes with the consent_records.status column. Supabase
-- `db lint` reports SQLSTATE 42702 "column reference status is ambiguous",
-- so any call to the function fails at runtime.
--
-- Fix: rename the variable to v_status and qualify column references.
-- Signature, security settings, search_path and grants are unchanged.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.is_consent_withdrawn(
  p_customer_id UUID,
  p_channel public.consent_channel,
  p_purpose public.consent_purpose
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_status public.consent_status;
BEGIN
  SELECT cr.status INTO v_status
  FROM public.consent_records cr
  WHERE cr.customer_id = p_customer_id
    AND cr.channel = p_channel
    AND cr.purpose = p_purpose
    AND cr.status = 'WITHDRAWN'
  ORDER BY cr.granted_at DESC
  LIMIT 1;

  RETURN v_status IS NOT NULL;
END;
$$;

-- Preserve EXECUTE grants from migration 017 (no anon access).
REVOKE ALL ON FUNCTION public.is_consent_withdrawn(UUID, public.consent_channel, public.consent_purpose) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_consent_withdrawn(UUID, public.consent_channel, public.consent_purpose) FROM anon;
GRANT EXECUTE ON FUNCTION public.is_consent_withdrawn(UUID, public.consent_channel, public.consent_purpose) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_consent_withdrawn(UUID, public.consent_channel, public.consent_purpose) TO authenticated;

-- Rollback (if needed): re-apply the function definition from migration 017.
-- (The ambiguous original would fail at runtime, so rollback is not advised.)
