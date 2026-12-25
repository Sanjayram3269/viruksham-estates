-- =============================================================================
-- Migration 020: Site Visit Customer RLS Policies (FINAL — PROFILE_ID MODEL)
-- Viruksham Estates — Phase 5 Customer Portal M4
-- Depends on: 005_crm.sql, 007_rls.sql, 018_customer_portal_rls.sql
-- =============================================================================

-- =====================================================================
-- CUSTOMER UPDATE RESTRICTIONS
-- =====================================================================
-- RLS row restrictions alone are INSUFFICIENT for field-level protection.
-- The application must use controlled server-side operations (stored functions)
-- for all customer site visit modifications. RLS policies below provide
-- SELECT protection only. UPDATE/DELETE must go through stored functions.
-- =====================================================================

-- -----------------------------------------------------------------------------
-- Customers can read their own site visits
-- OWNERSHIP: site_visits.customer_id → customers.id → customers.profile_id = auth.uid()
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Customers can select own site visits" ON public.site_visits;
CREATE POLICY "Customers can select own site visits"
  ON public.site_visits
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = site_visits.customer_id
        AND c.profile_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- Customers can insert new site visits (server sets customer_id)
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Customers can insert site visits" ON public.site_visits;
CREATE POLICY "Customers can insert site visits"
  ON public.site_visits
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = site_visits.customer_id
        AND c.profile_id = auth.uid()
    )
    AND status = 'SCHEDULED'
  );

-- NO UPDATE policy for customers (controlled server-side operation)
-- NO DELETE policy for customers
-- Reschedule/cancel via public.reschedule_site_visit() / public.cancel_site_visit()

-- -----------------------------------------------------------------------------
-- Stored function: reschedule_site_visit
-- Allows a customer to reschedule their own site visit.
-- Validates ownership, status, and new scheduled time.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reschedule_site_visit(
  p_visit_id UUID,
  p_new_scheduled_at TIMESTAMPTZ
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
SET row_security = off
AS $$
DECLARE
  v_customer_id UUID;
  v_current_status TEXT;
  v_result JSONB;
BEGIN
  -- Fetch visit with lock
  SELECT customer_id, status INTO v_customer_id, v_current_status
  FROM public.site_visits
  WHERE id = p_visit_id
  FOR UPDATE;

  IF v_customer_id IS NULL THEN
    v_result := pg_catalog.jsonb_build_object('success', FALSE, 'error', 'Site visit not found');
    RETURN v_result;
  END IF;

  -- Auth check
  IF auth.uid() IS NULL THEN
    v_result := pg_catalog.jsonb_build_object('success', FALSE, 'error', 'Authentication required');
    RETURN v_result;
  END IF;

  -- Ownership check (customer can only reschedule own visits)
  IF NOT public.is_admin() THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = v_customer_id AND c.profile_id = auth.uid()
    ) THEN
      v_result := pg_catalog.jsonb_build_object('success', FALSE, 'error', 'Not authorized to reschedule this visit');
      RETURN v_result;
    END IF;
  END IF;

  -- Status check: can only reschedule SCHEDULED visits
  IF v_current_status != 'SCHEDULED' THEN
    v_result := pg_catalog.jsonb_build_object('success', FALSE, 'error', 'Can only reschedule SCHEDULED visits');
    RETURN v_result;
  END IF;

  -- Validate new time is in the future
  IF p_new_scheduled_at <= pg_catalog.now() THEN
    v_result := pg_catalog.jsonb_build_object('success', FALSE, 'error', 'New scheduled time must be in the future');
    RETURN v_result;
  END IF;

  -- Update the visit
  UPDATE public.site_visits
  SET scheduled_at = p_new_scheduled_at,
      updated_at = pg_catalog.now()
  WHERE id = p_visit_id;

  v_result := pg_catalog.jsonb_build_object('success', TRUE, 'visit_id', p_visit_id, 'new_scheduled_at', p_new_scheduled_at);
  RETURN v_result;

EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'reschedule_site_visit failed: %', SQLERRM;
END;
$$;

REVOKE ALL ON FUNCTION public.reschedule_site_visit(UUID, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reschedule_site_visit(UUID, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION public.reschedule_site_visit(UUID, TIMESTAMPTZ) TO authenticated;

-- -----------------------------------------------------------------------------
-- Stored function: cancel_site_visit
-- Allows a customer to cancel their own site visit.
-- Validates ownership and status before cancellation.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_site_visit(
  p_visit_id UUID
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
SET row_security = off
AS $$
DECLARE
  v_customer_id UUID;
  v_current_status TEXT;
  v_result JSONB;
BEGIN
  -- Fetch visit with lock
  SELECT customer_id, status INTO v_customer_id, v_current_status
  FROM public.site_visits
  WHERE id = p_visit_id
  FOR UPDATE;

  IF v_customer_id IS NULL THEN
    v_result := pg_catalog.jsonb_build_object('success', FALSE, 'error', 'Site visit not found');
    RETURN v_result;
  END IF;

  -- Auth check
  IF auth.uid() IS NULL THEN
    v_result := pg_catalog.jsonb_build_object('success', FALSE, 'error', 'Authentication required');
    RETURN v_result;
  END IF;

  -- Ownership check
  IF NOT public.is_admin() THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = v_customer_id AND c.profile_id = auth.uid()
    ) THEN
      v_result := pg_catalog.jsonb_build_object('success', FALSE, 'error', 'Not authorized to cancel this visit');
      RETURN v_result;
    END IF;
  END IF;

  -- Status check: can only cancel SCHEDULED visits
  IF v_current_status != 'SCHEDULED' THEN
    v_result := pg_catalog.jsonb_build_object('success', FALSE, 'error', 'Can only cancel SCHEDULED visits');
    RETURN v_result;
  END IF;

  -- Cancel the visit
  UPDATE public.site_visits
  SET status = 'CANCELLED',
      updated_at = pg_catalog.now()
  WHERE id = p_visit_id;

  v_result := pg_catalog.jsonb_build_object('success', TRUE, 'visit_id', p_visit_id, 'status', 'CANCELLED');
  RETURN v_result;

EXCEPTION WHEN OTHERS THEN
  RAISE EXCEPTION 'cancel_site_visit failed: %', SQLERRM;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_site_visit(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_site_visit(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.cancel_site_visit(UUID) TO authenticated;