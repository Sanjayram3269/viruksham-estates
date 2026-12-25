-- =============================================================================
-- Migration 010: Lead Source Attribution
-- Viruksham Estates — Phase 4 Milestone 2
-- Depends on: 004_enquiries.sql
-- =============================================================================

-- Add attribution columns to enquiries table
ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS utm_source        TEXT,
  ADD COLUMN IF NOT EXISTS utm_medium         TEXT,
  ADD COLUMN IF NOT EXISTS utm_campaign       TEXT,
  ADD COLUMN IF NOT EXISTS utm_content        TEXT,
  ADD COLUMN IF NOT EXISTS utm_term           TEXT,
  ADD COLUMN IF NOT EXISTS first_landing_page TEXT,
  ADD COLUMN IF NOT EXISTS latest_landing_page TEXT,
  ADD COLUMN IF NOT EXISTS referring_url       TEXT,
  ADD COLUMN IF NOT EXISTS source_category     TEXT,
  ADD COLUMN IF NOT EXISTS captured_at        TIMESTAMPTZ DEFAULT now();

-- Index for analytics queries
CREATE INDEX IF NOT EXISTS idx_enquiries_utm_source ON public.enquiries(utm_source) WHERE utm_source IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_enquiries_source_category ON public.enquiries(source_category) WHERE source_category IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_enquiries_utm_campaign ON public.enquiries(utm_campaign) WHERE utm_campaign IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_enquiries_project_slug ON public.enquiries(project_slug) WHERE project_slug IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_enquiries_enquiry_type ON public.enquiries(enquiry_type);

-- Add attribution columns to site_visits (inherited from enquiry/customer)
ALTER TABLE public.site_visits
  ADD COLUMN IF NOT EXISTS utm_source        TEXT,
  ADD COLUMN IF NOT EXISTS utm_medium         TEXT,
  ADD COLUMN IF NOT EXISTS utm_campaign       TEXT,
  ADD COLUMN IF NOT EXISTS source_category     TEXT,
  ADD COLUMN IF NOT EXISTS referring_url       TEXT;
