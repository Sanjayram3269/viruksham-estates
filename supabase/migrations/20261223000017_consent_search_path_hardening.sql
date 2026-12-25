-- =============================================================================
-- Migration 017: Consent Function Search Path Hardening
-- Viruksham Estates — Phase 4 Security Hardening
-- Depends on: 20261223000009_consent_management.sql (consent_records table, 3 functions)
-- =============================================================================

-- PURPOSE: Add explicit search_path to SECURITY DEFINER consent functions.
-- The three consent functions (has_marketing_consent, has_transactional_consent,
-- is_consent_withdrawn) are SECURITY DEFINER but lack an explicit search_path.
-- This migration adds SET search_path = pg_catalog, public, pg_temp to prevent
-- search-path manipulation attacks.
--
-- SECURITY IMPACT:
-- - SECURITY DEFINER functions without search_path are vulnerable to
--   search-path manipulation (CVE-2024-10976 / CWE-426).
-- - Although function bodies use schema-qualified references (public.consent_records),
--   adding an explicit search_path is defense-in-depth.
-- - pg_catalog is listed first so PostgreSQL system functions (e.g., pg_catalog.now)
--   resolve to their safe definitions.
-- - public is listed second so application tables resolve correctly.
-- - pg_temp is listed last to prevent temp schema shadowing.
--
-- ANON ACCESS DECISION:
-- - Consent functions are NOT granted to anon. Only authenticated users and
--   service_role can call them. This prevents unauthenticated users from
--   checking consent status for arbitrary customer UUIDs.
-- - If client-side consent checks are needed for anon users in the future,
--   a new migration should grant anon access with documented justification.
--
-- CHANGES:
-- - Add SET search_path = pg_catalog, public, pg_temp to 3 functions
-- - No changes to function signatures, return types, or business logic
-- - No changes to ownership or EXECUTE permissions (except anon revocation)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- has_marketing_consent — hardened with explicit search_path
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_marketing_consent(
  p_customer_id UUID,
  p_channel public.consent_channel
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  latest_status public.consent_status;
BEGIN
  SELECT status INTO latest_status
  FROM public.consent_records
  WHERE customer_id = p_customer_id
    AND channel = p_channel
    AND purpose = 'MARKETING'
    AND status IN ('GRANTED', 'DECLINED', 'WITHDRAWN')
  ORDER BY granted_at DESC
  LIMIT 1;

  IF latest_status IS NULL THEN
    RETURN FALSE; -- No consent record = no consent
  END IF;

  RETURN latest_status = 'GRANTED';
END;
$$;

-- -----------------------------------------------------------------------------
-- has_transactional_consent — hardened with explicit search_path
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_transactional_consent(
  p_customer_id UUID,
  p_channel public.consent_channel
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  latest_status public.consent_status;
BEGIN
  SELECT status INTO latest_status
  FROM public.consent_records
  WHERE customer_id = p_customer_id
    AND channel = p_channel
    AND purpose = 'TRANSACTIONAL'
    AND status IN ('GRANTED', 'DECLINED', 'WITHDRAWN')
  ORDER BY granted_at DESC
  LIMIT 1;

  IF latest_status IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN latest_status = 'GRANTED';
END;
$$;

-- -----------------------------------------------------------------------------
-- is_consent_withdrawn — hardened with explicit search_path
-- -----------------------------------------------------------------------------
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
  status public.consent_status;
BEGIN
  SELECT status INTO status
  FROM public.consent_records
  WHERE customer_id = p_customer_id
    AND channel = p_channel
    AND purpose = p_purpose
    AND status = 'WITHDRAWN'
  ORDER BY granted_at DESC
  LIMIT 1;

  RETURN status IS NOT NULL;
END;
$$;

-- -----------------------------------------------------------------------------
-- Preserve EXECUTE grants (re-apply after CREATE OR REPLACE)
-- -----------------------------------------------------------------------------
-- Revoke from PUBLIC to prevent unrestricted access
REVOKE ALL ON FUNCTION public.has_marketing_consent(UUID, public.consent_channel) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_transactional_consent(UUID, public.consent_channel) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_consent_withdrawn(UUID, public.consent_channel, public.consent_purpose) FROM PUBLIC;

-- Revoke from anon (consent status checks require authentication)
REVOKE ALL ON FUNCTION public.has_marketing_consent(UUID, public.consent_channel) FROM anon;
REVOKE ALL ON FUNCTION public.has_transactional_consent(UUID, public.consent_channel) FROM anon;
REVOKE ALL ON FUNCTION public.is_consent_withdrawn(UUID, public.consent_channel, public.consent_purpose) FROM anon;

-- Grant to service_role (for backend operations)
GRANT EXECUTE ON FUNCTION public.has_marketing_consent(UUID, public.consent_channel) TO service_role;
GRANT EXECUTE ON FUNCTION public.has_transactional_consent(UUID, public.consent_channel) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_consent_withdrawn(UUID, public.consent_channel, public.consent_purpose) TO service_role;

-- Grant to authenticated (for client-side consent checks via RPC)
GRANT EXECUTE ON FUNCTION public.has_marketing_consent(UUID, public.consent_channel) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_transactional_consent(UUID, public.consent_channel) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_consent_withdrawn(UUID, public.consent_channel, public.consent_purpose) TO authenticated;

-- Rollback (if needed):
-- DROP FUNCTION IF EXISTS public.has_marketing_consent(UUID, public.consent_channel);
-- DROP FUNCTION IF EXISTS public.has_transactional_consent(UUID, public.consent_channel);
-- DROP FUNCTION IF EXISTS public.is_consent_withdrawn(UUID, public.consent_channel, public.consent_purpose);
-- (Then re-apply original 009 definitions without SET search_path)