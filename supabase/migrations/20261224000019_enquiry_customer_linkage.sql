-- =============================================================================
-- Migration 019: Enquiry Customer Linkage (FINAL — PROFILE_ID MODEL)
-- Viruksham Estates — Phase 5 Customer Portal M3
-- Depends on: 004_enquiries.sql, 005_crm.sql, 018_customer_portal_rls.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Add nullable customer_id to enquiries
-- -----------------------------------------------------------------------------

ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_enquiries_customer_id ON public.enquiries(customer_id);

-- -----------------------------------------------------------------------------
-- 2. CORRECTED RLS policies using profile_id ownership
-- -----------------------------------------------------------------------------

-- Customers can select their own enquiries
-- OWNERSHIP: enquiry.customer_id → customers.id → customers.profile_id = auth.uid()
DROP POLICY IF EXISTS "Customers can select own enquiries" ON public.enquiries;
CREATE POLICY "Customers can select own enquiries"
  ON public.enquiries
  FOR SELECT
  TO authenticated
  USING (
    customer_id IS NOT NULL
    AND customer_id IN (
      SELECT id FROM public.customers WHERE profile_id = auth.uid()
    )
  );

-- Customers can insert enquiries (server must derive customer_id from session)
-- WITH CHECK ensures customer_id is either NULL (anonymous) or owned by the authenticated user
DROP POLICY IF EXISTS "Customers can insert own enquiries" ON public.enquiries;
CREATE POLICY "Customers can insert own enquiries"
  ON public.enquiries
  FOR INSERT
  TO authenticated
  WITH CHECK (
    consent = true
    AND status::text = 'NEW'
    AND priority = 'NORMAL'
    AND assigned_to IS NULL
    AND source = 'WEBSITE'
    AND (
      customer_id IS NULL
      OR customer_id IN (
        SELECT id FROM public.customers WHERE profile_id = auth.uid()
      )
    )
  );