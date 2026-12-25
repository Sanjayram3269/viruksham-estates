-- =============================================================================
-- Migration 009: Consent Management
-- Viruksham Estates — Phase 4 Milestone 1
-- Depends on: 001_enums.sql, 002_profiles_and_auth.sql,
--             003_public_content.sql, 004_enquiries.sql,
--             005_crm.sql, 006_indexes.sql, 007_rls.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- consent_channels: Which channel the consent applies to.
-- -----------------------------------------------------------------------------
CREATE TYPE public.consent_channel AS ENUM ('EMAIL', 'WHATSAPP');

-- -----------------------------------------------------------------------------
-- consent_purposes: The purpose for which consent was given.
-- -----------------------------------------------------------------------------
CREATE TYPE public.consent_purpose AS ENUM ('TRANSACTIONAL', 'MARKETING');

-- -----------------------------------------------------------------------------
-- consent_status: Current status of the consent record.
-- -----------------------------------------------------------------------------
CREATE TYPE public.consent_status AS ENUM ('GRANTED', 'DECLINED', 'WITHDRAWN');

-- -----------------------------------------------------------------------------
-- consent_records: Auditable consent history per customer or enquiry.
-- Each row represents one consent capture event.
-- -----------------------------------------------------------------------------
CREATE TABLE public.consent_records (
  id                      UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id             UUID    REFERENCES public.customers(id) ON DELETE SET NULL,
  enquiry_id              UUID    REFERENCES public.enquiries(id) ON DELETE SET NULL,
  channel                 public.consent_channel NOT NULL,
  purpose                 public.consent_purpose NOT NULL,
  status                  public.consent_status NOT NULL,
  granted_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  withdrawn_at            TIMESTAMPTZ,
  source                  TEXT    NOT NULL, -- e.g. "enquiry_form", "site_visit_form", "admin_override"
  wording_version         TEXT    NOT NULL DEFAULT 'v1.0', -- Reference to the consent wording in effect
  metadata                JSONB, -- Free-form for additional context
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for common query patterns
CREATE INDEX idx_consent_records_customer ON public.consent_records(customer_id) WHERE customer_id IS NOT NULL;
CREATE INDEX idx_consent_records_enquiry ON public.consent_records(enquiry_id) WHERE enquiry_id IS NOT NULL;
CREATE INDEX idx_consent_records_channel_status ON public.consent_records(channel, status);
CREATE INDEX idx_consent_records_granted_at ON public.consent_records(granted_at DESC);

-- Partial unique index: one active consent record per (customer_id, channel, purpose)
CREATE UNIQUE INDEX idx_consent_unique_active ON public.consent_records(customer_id, channel, purpose)
  WHERE status IN ('GRANTED', 'DECLINED');

-- Partial unique index: one withdrawn record per (customer_id, channel, purpose)
CREATE UNIQUE INDEX idx_consent_unique_withdrawn ON public.consent_records(customer_id, channel, purpose)
  WHERE status = 'WITHDRAWN';

-- -----------------------------------------------------------------------------
-- RLS Policies
-- -----------------------------------------------------------------------------
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;

-- Admins can CRUD all consent records
CREATE POLICY "admins_full_access" ON public.consent_records
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Authenticated users can read their own consent if they have a customer record
CREATE POLICY "own_consent" ON public.consent_records
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.customers c
      WHERE c.id = consent_records.customer_id
      AND c.created_by = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- Helper function: Check if a customer has valid marketing consent for a channel
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_marketing_consent(
  p_customer_id UUID,
  p_channel public.consent_channel
) RETURNS BOOLEAN AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function: Check if a customer has valid transactional consent for a channel
CREATE OR REPLACE FUNCTION public.has_transactional_consent(
  p_customer_id UUID,
  p_channel public.consent_channel
) RETURNS BOOLEAN AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function: Check if a consent has been withdrawn
CREATE OR REPLACE FUNCTION public.is_consent_withdrawn(
  p_customer_id UUID,
  p_channel public.consent_channel,
  p_purpose public.consent_purpose
) RETURNS BOOLEAN AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;
