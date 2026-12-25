-- =============================================================================
-- Migration 014: Assignment Rules
-- Viruksham Estates — Phase 4 Milestone 4
-- Depends on: 002_profiles_and_auth.sql, 004_enquiries.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- assignment_rules: Admin-defined rules for lead assignment.
-- Each rule specifies a condition and a target assignee.
-- -----------------------------------------------------------------------------
CREATE TABLE public.assignment_rules (
  id                UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT    NOT NULL,
  description       TEXT,
  enabled           BOOLEAN NOT NULL DEFAULT true,
  condition_jsonb   JSONB   NOT NULL,
  assignee_id       UUID    NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  priority          INTEGER NOT NULL DEFAULT 1 CHECK (priority >= 1),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        UUID    REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- Indexes
CREATE INDEX idx_assignment_rules_enabled ON public.assignment_rules(enabled) WHERE enabled = true;
CREATE INDEX idx_assignment_rules_priority ON public.assignment_rules(priority DESC);

-- RLS
ALTER TABLE public.assignment_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins_full_access" ON public.assignment_rules
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Rollback:
-- DROP TABLE IF EXISTS public.assignment_rules;