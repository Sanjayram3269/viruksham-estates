-- Additive operational platform. Apply to an isolated test project first.
ALTER TYPE public.enquiry_status ADD VALUE IF NOT EXISTS 'FOLLOW_UP';
ALTER TYPE public.enquiry_status ADD VALUE IF NOT EXISTS 'QUALIFIED';
ALTER TYPE public.enquiry_status ADD VALUE IF NOT EXISTS 'CLOSED';
ALTER TYPE public.enquiry_status ADD VALUE IF NOT EXISTS 'NOT_INTERESTED';
ALTER TABLE public.projects ADD COLUMN archived_at timestamptz;
ALTER TABLE public.projects ADD COLUMN model_url text;
ALTER TABLE public.projects ADD CONSTRAINT archived_projects_private CHECK(archived_at IS NULL OR is_published=false);
ALTER TABLE public.enquiries ADD COLUMN priority text NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('LOW','NORMAL','HIGH','URGENT'));
ALTER TABLE public.enquiries ADD COLUMN assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.enquiries ADD COLUMN source text NOT NULL DEFAULT 'WEBSITE';
CREATE INDEX enquiries_assigned ON public.enquiries(assigned_to,status,created_at DESC);
CREATE TABLE public.enquiry_rate_windows (
 bucket text PRIMARY KEY, window_start timestamptz NOT NULL DEFAULT now(), attempts integer NOT NULL DEFAULT 0
);
ALTER TABLE public.enquiry_rate_windows ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.enquiry_rate_windows FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.protect_enquiry_submission() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE n integer; bucket_key text;
BEGIN
 IF length(trim(NEW.name))<2 OR length(NEW.name)>100 OR length(NEW.message)>5000 OR length(trim(NEW.message))<10 OR length(NEW.email)>254 OR NEW.phone !~ '^\+?[1-9][0-9]{9,14}$' OR NEW.phone ~ '^\+?([0-9])\1+$' THEN RAISE EXCEPTION 'Invalid enquiry fields'; END IF;
 -- Persistent per-contact throttling also covers direct anonymous database inserts.
 FOREACH bucket_key IN ARRAY ARRAY['email:'||md5(lower(NEW.email)),'phone:'||md5(NEW.phone)] LOOP
  INSERT INTO public.enquiry_rate_windows(bucket,attempts) VALUES(bucket_key,1)
  ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN enquiry_rate_windows.window_start<now()-interval '15 minutes' THEN 1 ELSE enquiry_rate_windows.attempts+1 END,
  window_start=CASE WHEN enquiry_rate_windows.window_start<now()-interval '15 minutes' THEN now() ELSE enquiry_rate_windows.window_start END RETURNING attempts INTO n;
  IF n>5 THEN RAISE EXCEPTION 'Too many enquiries for this contact. Try again later.' USING ERRCODE='P0001'; END IF;
 END LOOP;
 IF NEW.project_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.projects WHERE id=NEW.project_id AND is_published=true AND archived_at IS NULL) THEN RAISE EXCEPTION 'Project is not accepting public enquiries'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_enquiry_submission() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER validate_public_enquiry BEFORE INSERT ON public.enquiries FOR EACH ROW EXECUTE FUNCTION public.protect_enquiry_submission();
DROP POLICY "Anyone may submit an enquiry with consent" ON public.enquiries;
CREATE POLICY "Anyone may submit an enquiry with consent" ON public.enquiries FOR INSERT TO anon,authenticated
WITH CHECK(consent=true AND status::text='NEW' AND priority='NORMAL' AND assigned_to IS NULL AND source='WEBSITE');

CREATE TABLE public.enquiry_notes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), enquiry_id uuid NOT NULL REFERENCES public.enquiries(id) ON DELETE CASCADE,
 author_id uuid NOT NULL REFERENCES public.profiles(id), body text NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 5000), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.enquiry_tasks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), enquiry_id uuid NOT NULL REFERENCES public.enquiries(id) ON DELETE CASCADE,
 title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200), assigned_to uuid REFERENCES public.profiles(id),
 due_at timestamptz NOT NULL, reminder_minutes integer NOT NULL DEFAULT 60 CHECK (reminder_minutes BETWEEN 0 AND 10080),
 status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','COMPLETED','CANCELLED')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enquiry_tasks_due ON public.enquiry_tasks(due_at) WHERE status='PENDING';
CREATE TABLE public.notification_preferences (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 in_app boolean NOT NULL DEFAULT true, timezone text NOT NULL DEFAULT 'Asia/Kolkata',
 daily_summary boolean NOT NULL DEFAULT true, weekly_summary boolean NOT NULL DEFAULT true,
 summary_hour integer NOT NULL DEFAULT 9 CHECK (summary_hour BETWEEN 0 AND 23),
 sla_hours integer NOT NULL DEFAULT 24 CHECK (sla_hours BETWEEN 1 AND 168)
);
CREATE TABLE public.business_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK(id), business_name text NOT NULL DEFAULT 'Viruksham Estates',
 office_address text NOT NULL DEFAULT '', public_email text NOT NULL DEFAULT '', public_phone text NOT NULL DEFAULT '',
 timezone text NOT NULL DEFAULT 'Asia/Kolkata', followup_hours integer NOT NULL DEFAULT 24 CHECK(followup_hours BETWEEN 1 AND 720)
);
INSERT INTO public.business_settings(id) VALUES(true);
CREATE FUNCTION public.valid_timezone(value text) RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS $$ SELECT EXISTS(SELECT 1 FROM pg_timezone_names WHERE name=value) $$;
ALTER TABLE public.notification_preferences ADD CONSTRAINT preferences_timezone CHECK(public.valid_timezone(timezone));
ALTER TABLE public.business_settings ADD CONSTRAINT business_timezone CHECK(public.valid_timezone(timezone));
CREATE TABLE public.notification_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_key text NOT NULL UNIQUE, recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 category text NOT NULL, title text NOT NULL, body text NOT NULL, action_url text NOT NULL CHECK(action_url LIKE '/admin/%'),
 priority text NOT NULL DEFAULT 'NORMAL' CHECK(priority IN ('NORMAL','HIGH','URGENT')),
 due_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','DELIVERED','FAILED','SKIPPED')),
 attempts integer NOT NULL DEFAULT 0, last_error text, created_at timestamptz NOT NULL DEFAULT now(), delivered_at timestamptz
);
CREATE INDEX notification_jobs_due ON public.notification_jobs(due_at) WHERE status='PENDING';
CREATE TABLE public.notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job_id uuid NOT NULL UNIQUE REFERENCES public.notification_jobs(id),
 recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 category text NOT NULL, title text NOT NULL, body text NOT NULL, action_url text NOT NULL, priority text NOT NULL,
 read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_inbox ON public.notifications(recipient_id,created_at DESC);
CREATE TABLE public.notification_attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), job_id uuid NOT NULL REFERENCES public.notification_jobs(id),
 attempt integer NOT NULL, status text NOT NULL, error text, executed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.automation_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), started_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz,
 delivered integer NOT NULL DEFAULT 0, failed integer NOT NULL DEFAULT 0
);

DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['enquiry_notes','enquiry_tasks','business_settings'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE ON public.%I TO authenticated',t);
  EXECUTE format('CREATE POLICY admin_access ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK(public.is_admin())',t);
 END LOOP;
 FOREACH t IN ARRAY ARRAY['notification_jobs','notification_attempts','automation_runs'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('GRANT SELECT ON public.%I TO authenticated',t);
  EXECUTE format('CREATE POLICY admin_read ON public.%I FOR SELECT TO authenticated USING(public.is_admin())',t);
 END LOOP;
END $$;
REVOKE UPDATE ON public.enquiry_notes FROM authenticated;
DROP POLICY admin_access ON public.enquiry_notes;
CREATE POLICY admin_read_notes ON public.enquiry_notes FOR SELECT TO authenticated USING(public.is_admin());
CREATE POLICY admin_add_notes ON public.enquiry_notes FOR INSERT TO authenticated WITH CHECK(public.is_admin() AND author_id=auth.uid());
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE ON public.notification_preferences TO authenticated;
CREATE POLICY own_preferences ON public.notification_preferences TO authenticated USING(user_id=auth.uid() AND public.is_admin()) WITH CHECK(user_id=auth.uid() AND public.is_admin());
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE(read_at) ON public.notifications TO authenticated;
CREATE POLICY own_notifications ON public.notifications TO authenticated USING(recipient_id=auth.uid() AND public.is_admin()) WITH CHECK(recipient_id=auth.uid() AND public.is_admin());

-- Audit and queue are written in the same transaction as the source mutation.
CREATE FUNCTION public.queue_admin_event(event_key text, category text, title text, body text, action_url text, recipient uuid DEFAULT NULL, priority text DEFAULT 'NORMAL') RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 INSERT INTO public.notification_jobs(event_key,recipient_id,category,title,body,action_url,priority)
 SELECT queue_admin_event.event_key||':'||p.id,p.id,queue_admin_event.category,queue_admin_event.title,queue_admin_event.body,queue_admin_event.action_url,queue_admin_event.priority
 FROM public.profiles p LEFT JOIN public.notification_preferences pref ON pref.user_id=p.id
 WHERE p.role IN ('admin','superadmin') AND coalesce(pref.in_app,true) AND (recipient IS NULL OR p.id=recipient)
 ON CONFLICT DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.queue_admin_event(text,text,text,text,text,uuid,text) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.record_operational_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE event text; target uuid; detail jsonb;
BEGIN
 target:=NEW.id;
 IF TG_TABLE_NAME='enquiries' THEN
  IF TG_OP='INSERT' THEN event:='ENQUIRY_RECEIVED';
  ELSE
   IF NEW.status IS NOT DISTINCT FROM OLD.status AND NEW.priority IS NOT DISTINCT FROM OLD.priority AND NEW.assigned_to IS NOT DISTINCT FROM OLD.assigned_to THEN RETURN NEW; END IF;
   event:='ENQUIRY_UPDATED';
   detail:=jsonb_build_object('from',OLD.status,'to',NEW.status,'priority',NEW.priority,'assigned_to',NEW.assigned_to);
  END IF;
 ELSIF TG_TABLE_NAME='projects' THEN
  IF TG_OP='UPDATE' AND (to_jsonb(NEW)-'updated_at') IS NOT DISTINCT FROM (to_jsonb(OLD)-'updated_at') THEN RETURN NEW; END IF;
  event:=CASE WHEN NEW.is_published AND (TG_OP='INSERT' OR NOT OLD.is_published) THEN 'PROJECT_PUBLISHED' WHEN TG_OP='UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN 'PROJECT_STATUS_CHANGED' WHEN TG_OP='UPDATE' AND NEW.availability IS DISTINCT FROM OLD.availability THEN 'PROJECT_AVAILABILITY_CHANGED' ELSE 'PROJECT_UPDATED' END;
  detail:=jsonb_build_object('published',NEW.is_published,'status',NEW.status,'archived_at',NEW.archived_at);
 ELSIF TG_TABLE_NAME='enquiry_notes' THEN event:='NOTE_ADDED';target:=NEW.enquiry_id;
 ELSE event:='FOLLOWUP_'||NEW.status;target:=NEW.enquiry_id;detail:=jsonb_build_object('due_at',NEW.due_at,'task_id',NEW.id,'assigned_to',NEW.assigned_to); END IF;
 INSERT INTO public.activity_logs(actor_id,action,target_table,target_id,metadata) VALUES(auth.uid(),event,TG_TABLE_NAME,target,coalesce(detail,'{}'));
 IF TG_TABLE_NAME IN ('enquiries','projects') THEN
  PERFORM public.queue_admin_event(event||':'||NEW.id||':'||gen_random_uuid(),event,replace(event,'_',' '),'Open the workspace to review this event.',CASE WHEN TG_TABLE_NAME='projects' THEN '/admin/projects' ELSE '/admin/enquiries' END);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER enquiry_audit AFTER INSERT OR UPDATE ON public.enquiries FOR EACH ROW EXECUTE FUNCTION public.record_operational_change();
CREATE TRIGGER project_audit AFTER INSERT OR UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.record_operational_change();
CREATE TRIGGER note_audit AFTER INSERT ON public.enquiry_notes FOR EACH ROW EXECUTE FUNCTION public.record_operational_change();
CREATE TRIGGER task_audit AFTER INSERT OR UPDATE ON public.enquiry_tasks FOR EACH ROW EXECUTE FUNCTION public.record_operational_change();
REVOKE ALL ON FUNCTION public.record_operational_change() FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.update_enquiry(enquiry_id uuid, next_status text, next_priority text, next_assignee uuid DEFAULT NULL) RETURNS public.enquiries
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE current public.enquiries; result public.enquiries;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator privileges required' USING ERRCODE='42501'; END IF;
 SELECT * INTO STRICT current FROM public.enquiries WHERE id=enquiry_id FOR UPDATE;
 IF next_status NOT IN ('NEW','IN_REVIEW','CONTACTED','FOLLOW_UP','QUALIFIED','CONVERTED','CLOSED','NOT_INTERESTED','ARCHIVED') THEN RAISE EXCEPTION 'Unknown status'; END IF;
 IF current.status::text IN ('CONVERTED','CLOSED','NOT_INTERESTED','ARCHIVED') AND next_status<>current.status::text AND next_status<>'NEW' THEN RAISE EXCEPTION 'Reopen this enquiry before changing its status'; END IF;
 IF current.status::text='NEW' AND next_status IN ('QUALIFIED','CONVERTED') THEN RAISE EXCEPTION 'Contact the enquiry before qualification or conversion'; END IF;
 IF next_assignee IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=next_assignee AND role IN ('admin','superadmin')) THEN RAISE EXCEPTION 'Assignee must be an administrator'; END IF;
 UPDATE public.enquiries SET status=next_status::public.enquiry_status,priority=next_priority,assigned_to=next_assignee WHERE id=enquiry_id RETURNING * INTO result;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.update_enquiry(uuid,text,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.update_enquiry(uuid,text,text,uuid) TO authenticated;

CREATE FUNCTION public.process_notification_jobs(batch_size integer DEFAULT 100) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE j public.notification_jobs; run_id uuid; n_delivered integer:=0; n_failed integer:=0; err text;
BEGIN
 INSERT INTO public.automation_runs DEFAULT VALUES RETURNING id INTO run_id;
 FOR j IN SELECT * FROM public.notification_jobs WHERE status='PENDING' AND due_at<=now() ORDER BY due_at LIMIT least(greatest(batch_size,1),500) FOR UPDATE SKIP LOCKED LOOP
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

CREATE FUNCTION public.run_operational_automation() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE t record; p record; local_time timestamp; summary text;
BEGIN
 DELETE FROM public.enquiry_rate_windows WHERE window_start<now()-interval '1 day';
 -- One reminder per task revision and administrator. A completed/rescheduled task cannot keep producing old reminders.
 FOR t IN SELECT * FROM public.enquiry_tasks WHERE status='PENDING' AND due_at-make_interval(mins=>reminder_minutes)<=now() LOOP
  PERFORM public.queue_admin_event('task:'||t.id||':'||t.due_at||':'||CASE WHEN t.due_at<now() THEN 'overdue' ELSE 'due' END,
   CASE WHEN t.due_at<now() THEN 'FOLLOWUP_OVERDUE' ELSE 'FOLLOWUP_DUE' END,
   CASE WHEN t.due_at<now() THEN 'Follow-up overdue' ELSE 'Follow-up approaching' END,t.title,'/admin/followups',t.assigned_to,CASE WHEN t.due_at<now() THEN 'HIGH' ELSE 'NORMAL' END);
 END LOOP;
 FOR p IN SELECT profiles.id,coalesce(pref.timezone,(SELECT timezone FROM public.business_settings WHERE id=true),'Asia/Kolkata') timezone,coalesce(pref.summary_hour,9) summary_hour,coalesce(pref.sla_hours,24) sla,coalesce(pref.daily_summary,true) daily,coalesce(pref.weekly_summary,true) weekly
 FROM public.profiles LEFT JOIN public.notification_preferences pref ON pref.user_id=profiles.id WHERE role IN ('admin','superadmin') LOOP
  FOR t IN SELECT id FROM public.enquiries WHERE status::text='NEW' AND created_at<now()-make_interval(hours=>p.sla) AND (assigned_to IS NULL OR assigned_to=p.id) LOOP
   PERFORM public.queue_admin_event('uncontacted:'||t.id,'UNCONTACTED','Enquiry awaiting contact','The configured contact SLA has elapsed.','/admin/enquiries',p.id,'HIGH');
  END LOOP;
  local_time:=now() AT TIME ZONE p.timezone;
  IF extract(hour FROM local_time)>=p.summary_hour THEN
   SELECT format('%s new enquiries; %s pending follow-ups; %s overdue.',(SELECT count(*) FROM public.enquiries WHERE created_at>now()-interval '1 day'),(SELECT count(*) FROM public.enquiry_tasks WHERE status='PENDING'),(SELECT count(*) FROM public.enquiry_tasks WHERE status='PENDING' AND due_at<now())) INTO summary;
   IF p.daily THEN PERFORM public.queue_admin_event('daily:'||local_time::date,'DAILY_SUMMARY','Daily activity',summary,'/admin/dashboard',p.id); END IF;
   IF p.weekly THEN
    SELECT format('%s enquiries in seven days; %s completed follow-ups; %s publication events.',(SELECT count(*) FROM public.enquiries WHERE created_at>now()-interval '7 days'),(SELECT count(*) FROM public.enquiry_tasks WHERE status='COMPLETED' AND updated_at>now()-interval '7 days'),(SELECT count(*) FROM public.activity_logs WHERE action='PROJECT_PUBLISHED' AND created_at>now()-interval '7 days')) INTO summary;
    PERFORM public.queue_admin_event('weekly:'||date_trunc('week',local_time)::date,'WEEKLY_SUMMARY','Weekly activity',summary,'/admin/analytics',p.id);
   END IF;
  END IF;
 END LOOP;
 RETURN public.process_notification_jobs(100);
END $$;
REVOKE ALL ON FUNCTION public.run_operational_automation() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.run_operational_automation() TO service_role;

CREATE FUNCTION public.duplicate_project(project_id uuid) RETURNS public.projects
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE original public.projects; copied public.projects;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator privileges required' USING ERRCODE='42501'; END IF;
 SELECT * INTO STRICT original FROM public.projects WHERE id=project_id;
 INSERT INTO public.projects(slug,title,subtitle,category,status,location,description,overview,highlights,amenities,pricing,availability,coordinates,display_order,model_url)
 VALUES(original.slug||'-copy-'||substr(gen_random_uuid()::text,1,8),original.title||' (draft copy)',original.subtitle,original.category,original.status,original.location,original.description,original.overview,original.highlights,original.amenities,original.pricing,original.availability,original.coordinates,original.display_order,original.model_url)
 RETURNING * INTO copied;
 INSERT INTO public.project_media(project_id,media_type,url,caption,display_order)
 SELECT copied.id,m.media_type,m.url,m.caption,m.display_order FROM public.project_media m WHERE m.project_id=original.id;
 RETURN copied;
END $$;
REVOKE ALL ON FUNCTION public.duplicate_project(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.duplicate_project(uuid) TO authenticated;
