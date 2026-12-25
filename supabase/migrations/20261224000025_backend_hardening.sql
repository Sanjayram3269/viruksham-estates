-- =============================================================================
-- Migration 025: Backend Hardening
-- Viruksham Estates — Accelerated Delivery Sprint
-- Depends on: 008_operations.sql, 009_consent_management.sql,
--             011..016 Phase 4 tables, 022_consent_customer_rls.sql
-- =============================================================================
-- Fixes:
-- 1. Remove the legacy consent SELECT policy that used customers.created_by.
--    Customer consent access must use the explicit profile_id ownership chain.
-- 2. Close anon/PUBLIC access on Phase 4/5 tables created after migration 007.
-- 3. Allow webhook delivery statuses (DELIVERED, READ) in notification_jobs.
-- 4. Keep provider-channel jobs (EMAIL/WHATSAPP) out of the in-app DB worker so
--    the authenticated worker endpoint can deliver them with consent checks.
-- 5. Add the automation_rules table used by the admin automation API.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Consent policies: profile_id ownership only
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS own_consent ON public.consent_records;

-- -----------------------------------------------------------------------------
-- 2. Table privileges for Phase 4/5 tables
-- -----------------------------------------------------------------------------
REVOKE ALL ON public.consent_records FROM PUBLIC, anon;
REVOKE ALL ON public.site_visit_reminders FROM PUBLIC, anon;
REVOKE ALL ON public.lead_alerts FROM PUBLIC, anon;
REVOKE ALL ON public.site_visit_outcomes FROM PUBLIC, anon;
REVOKE ALL ON public.assignment_rules FROM PUBLIC, anon;
REVOKE ALL ON public.webhook_events FROM PUBLIC, anon;

-- Consent records: customers may read and create new consent captures only.
-- Withdrawal is done by public.withdraw_consent() (SECURITY DEFINER).
REVOKE UPDATE, DELETE ON public.consent_records FROM authenticated;
GRANT SELECT, INSERT ON public.consent_records TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_visit_reminders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lead_alerts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_visit_outcomes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assignment_rules TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.webhook_events TO authenticated;

-- -----------------------------------------------------------------------------
-- 3. Webhook delivery statuses
-- -----------------------------------------------------------------------------
ALTER TABLE public.notification_jobs DROP CONSTRAINT IF EXISTS notification_jobs_delivery_status_check;
ALTER TABLE public.notification_jobs ADD CONSTRAINT notification_jobs_delivery_status_check
  CHECK (delivery_status IN ('PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'RETRYING'));

-- -----------------------------------------------------------------------------
-- 4. In-app notification worker: process IN_APP jobs only
--    Provider jobs (EMAIL/WHATSAPP) are delivered by the secure worker API.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_notification_jobs(batch_size integer DEFAULT 100) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE j public.notification_jobs; run_id uuid; n_delivered integer:=0; n_failed integer:=0; err text;
BEGIN
 INSERT INTO public.automation_runs DEFAULT VALUES RETURNING id INTO run_id;
 FOR j IN SELECT * FROM public.notification_jobs
   WHERE status='PENDING' AND due_at<=now() AND channel='IN_APP'
   ORDER BY due_at LIMIT least(greatest(batch_size,1),500) FOR UPDATE SKIP LOCKED LOOP
  BEGIN
   IF NOT coalesce((SELECT in_app FROM public.notification_preferences WHERE user_id=j.recipient_id),true)
    OR (j.category IN ('FOLLOWUP_DUE','FOLLOWUP_OVERDUE') AND NOT EXISTS(
      SELECT 1 FROM public.enquiry_tasks t WHERE t.status='PENDING'
      AND j.event_key LIKE 'task:'||t.id||':'||t.due_at||':%'
      AND (t.assigned_to IS NULL OR t.assigned_to=j.recipient_id)))
    OR (j.category='UNCONTACTED' AND NOT EXISTS(
      SELECT 1 FROM public.enquiries e WHERE e.status::text='NEW'
      AND j.event_key LIKE 'uncontacted:'||e.id||':%'
      AND (e.assigned_to IS NULL OR e.assigned_to=j.recipient_id))) THEN
    UPDATE public.notification_jobs SET status='SKIPPED',attempts=attempts+1 WHERE id=j.id;
    INSERT INTO public.notification_attempts(job_id,attempt,status) VALUES(j.id,j.attempts+1,'SKIPPED');
    CONTINUE;
   END IF;
   INSERT INTO public.notifications(job_id,recipient_id,category,title,body,action_url,priority)
   SELECT j.id,j.recipient_id,j.category,j.title,j.body,j.action_url,j.priority
   WHERE coalesce((SELECT in_app FROM public.notification_preferences WHERE user_id=j.recipient_id),true)
   ON CONFLICT(job_id) DO NOTHING;
   UPDATE public.notification_jobs SET status='DELIVERED',attempts=attempts+1,delivered_at=now(),last_error=NULL WHERE id=j.id;
   INSERT INTO public.notification_attempts(job_id,attempt,status) VALUES(j.id,j.attempts+1,'DELIVERED');
   n_delivered:=n_delivered+1;
  EXCEPTION WHEN OTHERS THEN
   GET STACKED DIAGNOSTICS err=MESSAGE_TEXT;
   UPDATE public.notification_jobs SET attempts=attempts+1,last_error=err,status=CASE WHEN attempts+1>=5 THEN 'FAILED' ELSE 'PENDING' END,due_at=now()+make_interval(mins=>least(60,power(2,j.attempts)::integer)) WHERE id=j.id;
   INSERT INTO public.notification_attempts(job_id,attempt,status,error) VALUES(j.id,j.attempts+1,'FAILED',err);
   IF j.attempts+1>=5 THEN PERFORM public.queue_admin_event('job-failed:'||j.id,'SYSTEM_HEALTH','Notification needs attention','A job exhausted its retry limit. Review automation history.','/admin/notifications',NULL,'URGENT'); END IF;
   n_failed:=n_failed+1;
  END;
 END LOOP;
 UPDATE public.automation_runs SET completed_at=now(),delivered=n_delivered,failed=n_failed WHERE id=run_id;
 RETURN jsonb_build_object('run_id',run_id,'delivered',n_delivered,'failed',n_failed);
END $$;
REVOKE ALL ON FUNCTION public.process_notification_jobs(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.process_notification_jobs(integer) TO service_role;

-- -----------------------------------------------------------------------------
-- 5. Automation rules (admin automation API)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.automation_rules (
  id                UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT    NOT NULL,
  description       TEXT    NOT NULL DEFAULT '',
  enabled           BOOLEAN NOT NULL DEFAULT true,
  interval_minutes  INTEGER NOT NULL CHECK (interval_minutes BETWEEN 1 AND 10080),
  retry_policy      TEXT    NOT NULL DEFAULT 'NONE'
                            CHECK (retry_policy IN ('NONE', 'EXPONENTIAL', 'CONSTANT')),
  retry_count       INTEGER NOT NULL DEFAULT 0 CHECK (retry_count BETWEEN 0 AND 10),
  last_executed_at  TIMESTAMPTZ,
  execution_count   INTEGER NOT NULL DEFAULT 0,
  success_count     INTEGER NOT NULL DEFAULT 0,
  failure_count     INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.automation_rules FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_rules TO authenticated;

DROP POLICY IF EXISTS admin_access ON public.automation_rules;
CREATE POLICY admin_access ON public.automation_rules
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Rollback (if needed):
-- DROP TABLE IF EXISTS public.automation_rules;
-- Re-create process_notification_jobs() from migration 008.
-- Restore delivery_status constraint from migration 015.
