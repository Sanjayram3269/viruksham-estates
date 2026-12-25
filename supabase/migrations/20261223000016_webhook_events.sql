-- =============================================================================
-- Migration 016: Webhook Events (Replay Protection)
-- Viruksham Estates — Phase 4 Milestone 6
-- Depends on: 008_operations.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- webhook_events: Tracks processed webhook events for replay protection.
-- Each row represents one processed webhook event from a provider.
-- -----------------------------------------------------------------------------
CREATE TABLE public.webhook_events (
  id                UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  provider          TEXT    NOT NULL CHECK (provider IN ('RESEND', 'META_WHATSAPP')),
  event_id          TEXT    NOT NULL,
  event_type        TEXT,
  processed_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  payload_hash      TEXT,
  -- Prevent duplicate processing of the same event
  UNIQUE (provider, event_id)
);

-- Indexes
CREATE INDEX idx_webhook_events_provider ON public.webhook_events(provider, event_id);
CREATE INDEX idx_webhook_events_processed ON public.webhook_events(processed_at DESC);

-- RLS
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins_full_access" ON public.webhook_events
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Rollback:
-- DROP TABLE IF EXISTS public.webhook_events;