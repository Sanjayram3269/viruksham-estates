-- Run only after migration 008 is verified in an isolated project and production rollout is approved.
-- This schedules internal database notifications only. No external messages are sent.
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('viruksham-operations','* * * * *','SELECT public.run_operational_automation();');
-- Inspect execution: SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 20;
