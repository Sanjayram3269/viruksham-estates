-- =============================================================================
-- Migration 013: Site Visit Outcomes
-- Viruksham Estates — Phase 4 Milestone 4
-- Depends on: 005_crm.sql (site_visits), 002_profiles_and_auth.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- site_visit_outcomes: Outcome recording after a site visit.
-- One outcome per visit.
-- -----------------------------------------------------------------------------
CREATE TABLE public.site_visit_outcomes (
  id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id        UUID    NOT NULL REFERENCES public.site_visits(id) ON DELETE CASCADE,
  outcome         TEXT    NOT NULL
                          CHECK (outcome IN ('INTERESTED', 'NOT_INTERESTED', 'NEEDS_FOLLOW_UP', 'CONVERTED', 'NO_SHOW')),
  interest_level  TEXT    CHECK (interest_level IN ('HIGH', 'MEDIUM', 'LOW')),
  next_steps      TEXT,
  recorded_by     UUID    REFERENCES public.profiles(id) ON DELETE SET NULL,
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- One outcome per visit
  UNIQUE (visit_id)
);

-- Indexes
CREATE INDEX idx_visit_outcomes_visit ON public.site_visit_outcomes(visit_id);
CREATE INDEX idx_visit_outcomes_outcome ON public.site_visit_outcomes(outcome);

-- RLS
ALTER TABLE public.site_visit_outcomes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins_full_access" ON public.site_visit_outcomes
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Rollback:
-- DROP TABLE IF EXISTS public.site_visit_outcomes;