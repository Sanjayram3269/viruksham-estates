-- Manual rollback for migration 20261102000008_operations.sql.
-- Review only. Do not run on production without explicit approval and a fresh backup.
-- This removes all objects created by migration 008. It keeps existing data in projects,
-- enquiries, project_media and activity_logs.
-- PostgreSQL cannot easily drop single enum labels. FOLLOW_UP, QUALIFIED, CLOSED and
-- NOT_INTERESTED stay on public.enquiry_status and are harmless when unused.
BEGIN;

DROP TRIGGER IF EXISTS validate_public_enquiry ON public.enquiries;
DROP TRIGGER IF EXISTS enquiry_audit ON public.enquiries;
DROP TRIGGER IF EXISTS project_audit ON public.projects;
DROP TRIGGER IF EXISTS note_audit ON public.enquiry_notes;
DROP TRIGGER IF EXISTS task_audit ON public.enquiry_tasks;

-- Drop new tables in foreign-key safe order.
DROP TABLE IF EXISTS public.notification_attempts;
DROP TABLE IF EXISTS public.notifications;
DROP TABLE IF EXISTS public.notification_jobs;
DROP TABLE IF EXISTS public.automation_runs;
DROP TABLE IF EXISTS public.notification_preferences;
DROP TABLE IF EXISTS public.enquiry_tasks;
DROP TABLE IF EXISTS public.enquiry_notes;
DROP TABLE IF EXISTS public.enquiry_rate_windows;
DROP TABLE IF EXISTS public.business_settings;

DROP FUNCTION IF EXISTS public.record_operational_change();
DROP FUNCTION IF EXISTS public.protect_enquiry_submission();
DROP FUNCTION IF EXISTS public.queue_admin_event(text, text, text, text, text, uuid, text);
DROP FUNCTION IF EXISTS public.update_enquiry(uuid, text, text, uuid);
DROP FUNCTION IF EXISTS public.process_notification_jobs(integer);
DROP FUNCTION IF EXISTS public.run_operational_automation();
DROP FUNCTION IF EXISTS public.duplicate_project(uuid);
DROP FUNCTION IF EXISTS public.valid_timezone(text);

-- The new enquiry insert policy depends on new columns, so drop it before the columns.
DROP POLICY IF EXISTS "Anyone may submit an enquiry with consent" ON public.enquiries;

-- Revert columns and indexes added to existing tables.
DROP INDEX IF EXISTS public.enquiries_assigned;
ALTER TABLE public.enquiries
  DROP COLUMN IF EXISTS priority,
  DROP COLUMN IF EXISTS assigned_to,
  DROP COLUMN IF EXISTS source;
ALTER TABLE public.projects DROP CONSTRAINT IF EXISTS archived_projects_private;
ALTER TABLE public.projects
  DROP COLUMN IF EXISTS archived_at,
  DROP COLUMN IF EXISTS model_url;

-- Restore the original public enquiry policy from migration 007.
CREATE POLICY "Anyone may submit an enquiry with consent"
  ON public.enquiries
  FOR INSERT
  WITH CHECK (consent = true);

COMMIT;
