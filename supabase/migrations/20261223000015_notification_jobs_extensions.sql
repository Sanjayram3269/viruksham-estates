-- =============================================================================
-- Migration 015: Notification Jobs Extensions
-- Viruksham Estates — Phase 4 Milestone 4/5
-- Depends on: 008_operations.sql
-- =============================================================================
-- Adds columns required by notification worker, automation, and communication
-- center code that are not in the original migration 008 definition.
-- -----------------------------------------------------------------------------

-- Extend notification_jobs table with additional columns
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS processing_started_at TIMESTAMPTZ;
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS processing_completed_at TIMESTAMPTZ;
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS consent_checked BOOLEAN DEFAULT false;
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS consent_result TEXT;
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS delivery_status TEXT DEFAULT 'PENDING'
  CHECK (delivery_status IN ('PENDING', 'SENT', 'FAILED', 'RETRYING'));
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS provider_message_id TEXT;
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS idempotency_key TEXT;
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS max_retries INTEGER DEFAULT 5 CHECK (max_retries >= 1);
ALTER TABLE public.notification_jobs ADD COLUMN IF NOT EXISTS channel TEXT NOT NULL DEFAULT 'IN_APP'
  CHECK (channel IN ('IN_APP', 'EMAIL', 'WHATSAPP'));

-- Update status CHECK constraint to include all statuses used by code
ALTER TABLE public.notification_jobs DROP CONSTRAINT IF EXISTS notification_jobs_status_check;
ALTER TABLE public.notification_jobs ADD CONSTRAINT notification_jobs_status_check
  CHECK (status IN ('PENDING', 'QUEUED', 'PROCESSING', 'DELIVERED', 'FAILED', 'SKIPPED', 'CANCELLED', 'REQUEUED'));

-- Indexes for new columns
CREATE INDEX IF NOT EXISTS idx_notification_jobs_processing ON public.notification_jobs(processing_started_at) WHERE processing_started_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notification_jobs_delivery_status ON public.notification_jobs(delivery_status) WHERE status = 'PROCESSING';
CREATE INDEX IF NOT EXISTS idx_notification_jobs_provider_id ON public.notification_jobs(provider_message_id) WHERE provider_message_id IS NOT NULL;

-- RLS
ALTER TABLE public.notification_jobs ENABLE ROW LEVEL SECURITY;

-- Update existing RLS policy if it exists
-- (policy already defined in migration 008; just ensure it covers new columns)
COMMENT ON TABLE public.notification_jobs IS 'Notification jobs with extended fields for worker processing';

-- Rollback:
-- Each ALTER COLUMN DROP IF needed, but standard rollback would remove all added columns.
-- DROP TABLE IF EXISTS public.notification_jobs; -- Would also drop data