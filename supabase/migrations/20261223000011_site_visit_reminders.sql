-- =============================================================================
-- Migration 011: Site Visit Reminders
-- Viruksham Estates — Phase 4 Milestone 4
-- Depends on: 005_crm.sql (site_visits), 002_profiles_and_auth.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- site_visit_reminders: Scheduled reminders for upcoming site visits.
-- Each row tracks one reminder schedule per visit.
-- -----------------------------------------------------------------------------
CREATE TABLE public.site_visit_reminders (
  id                      UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id                UUID    NOT NULL REFERENCES public.site_visits(id) ON DELETE CASCADE,
  reminder_interval_minutes INTEGER NOT NULL DEFAULT 60 CHECK (reminder_interval_minutes BETWEEN 1 AND 10080),
  next_reminder_at        TIMESTAMPTZ NOT NULL,
  status                  TEXT    NOT NULL DEFAULT 'SCHEDULED'
                                CHECK (status IN ('SCHEDULED', 'SENT', 'CANCELLED', 'OBSOLETE')),
  sent_count              INTEGER NOT NULL DEFAULT 0,
  last_sent_at            TIMESTAMPTZ,
  cancellation_reason     TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_reminders_visit ON public.site_visit_reminders(visit_id);
CREATE INDEX idx_reminders_next ON public.site_visit_reminders(next_reminder_at) WHERE status = 'SCHEDULED';
CREATE INDEX idx_reminders_status ON public.site_visit_reminders(status);

-- RLS
ALTER TABLE public.site_visit_reminders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins_full_access" ON public.site_visit_reminders
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Atomic increment function for sent_count
CREATE OR REPLACE FUNCTION public.increment_sent_count(
  p_reminder_id UUID
) RETURNS INTEGER AS $$
DECLARE
  new_count INTEGER;
BEGIN
  UPDATE public.site_visit_reminders
  SET sent_count = sent_count + 1,
      status = 'SENT',
      last_sent_at = now(),
      updated_at = now()
  WHERE id = p_reminder_id
  RETURNING sent_count INTO new_count;

  IF new_count IS NULL THEN
    RAISE EXCEPTION 'Reminder not found: %', p_reminder_id;
  END IF;

  RETURN new_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

REVOKE ALL ON FUNCTION public.increment_sent_count(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_sent_count(UUID) TO service_role;

-- Rollback:
-- DROP FUNCTION IF EXISTS public.increment_sent_count(UUID);
-- DROP TABLE IF EXISTS public.site_visit_reminders;