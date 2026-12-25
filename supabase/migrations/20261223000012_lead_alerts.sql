-- =============================================================================
-- Migration 012: Lead Alerts
-- Viruksham Estates — Phase 4 Milestone 4
-- Depends on: 004_enquiries.sql, 002_profiles_and_auth.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- lead_alerts: SLA monitoring and overdue alert tracking for enquiries.
-- Each row tracks one alert event per enquiry.
-- -----------------------------------------------------------------------------
CREATE TABLE public.lead_alerts (
  id               UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id       UUID    NOT NULL REFERENCES public.enquiries(id) ON DELETE CASCADE,
  triggered_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  sla_hours        INTEGER NOT NULL DEFAULT 24 CHECK (sla_hours BETWEEN 1 AND 168),
  escalation_hours INTEGER NOT NULL DEFAULT 48 CHECK (escalation_hours BETWEEN 1 AND 720),
  status           TEXT    NOT NULL DEFAULT 'ACTIVE'
                           CHECK (status IN ('ACTIVE', 'RESOLVED', 'ESCALATED')),
  resolved_at      TIMESTAMPTZ,
  resolved_by      UUID    REFERENCES public.profiles(id) ON DELETE SET NULL,
  escalated_at     TIMESTAMPTZ,
  escalated_by     UUID    REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_lead_alerts_enquiry ON public.lead_alerts(enquiry_id);
CREATE INDEX idx_lead_alerts_status ON public.lead_alerts(status) WHERE status = 'ACTIVE';
CREATE INDEX idx_lead_alerts_triggered ON public.lead_alerts(triggered_at DESC);

-- RLS
ALTER TABLE public.lead_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins_full_access" ON public.lead_alerts
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Rollback:
-- DROP TABLE IF EXISTS public.lead_alerts;