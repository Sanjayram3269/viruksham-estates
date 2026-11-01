import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

test('real PostgreSQL migrations, atomic CRM audit, durable reminders, idempotency and RLS', async()=>{
 const db=new PGlite();
 try {
 await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
 CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.role',true),'') $$;
 GRANT USAGE ON SCHEMA public,auth TO anon,authenticated,service_role;
 GRANT EXECUTE ON FUNCTION auth.uid(),auth.role() TO anon,authenticated,service_role;`);
 for(const file of readdirSync('supabase/migrations').filter(x=>x.endsWith('.sql')).sort()) await db.exec(readFileSync(`supabase/migrations/${file}`,'utf8'));
 const admin='00000000-0000-4000-8000-000000000001';
 await db.exec(`INSERT INTO auth.users VALUES('${admin}','admin@example.invalid');
 SELECT set_config('request.jwt.claim.role','service_role',false);
 INSERT INTO public.profiles(id,email,full_name,role) VALUES('${admin}','admin@example.invalid','Test admin','admin');
 SELECT set_config('request.jwt.claim.role','',false);`);
 const {rows:[enquiry]}=await db.query(`INSERT INTO public.enquiries(name,email,phone,message,enquiry_type,preferred_contact,consent,created_at) VALUES('QA lead','lead@example.invalid','+919876543210','Database integration fixture','GENERAL','EMAIL',true,now()-interval '2 days') RETURNING id`);
 assert.equal((await db.query('SELECT count(*)::int n FROM public.notification_jobs')).rows[0].n,1);
 const run1=(await db.query('SELECT public.run_operational_automation() result')).rows[0].result;
 assert.ok(run1.delivered>=2,'New enquiry and uncontacted SLA notifications executed');
 const before=(await db.query('SELECT count(*)::int n FROM public.notifications')).rows[0].n;
 await db.query('SELECT public.run_operational_automation()');
 assert.equal((await db.query('SELECT count(*)::int n FROM public.notifications')).rows[0].n,before,'Retries must not duplicate delivered events');
 await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${admin}',false);`);
 await db.query('SELECT public.update_enquiry($1,$2,$3,$4)',[enquiry.id,'CONTACTED','HIGH',admin]);
 assert.equal((await db.query("SELECT count(*)::int n FROM public.activity_logs WHERE action='ENQUIRY_UPDATED'")).rows[0].n,1);
 await assert.rejects(db.query('SELECT public.update_enquiry($1,$2,$3,$4)',[enquiry.id,'INVALID','HIGH',admin]));
 assert.equal((await db.query('SELECT status::text status FROM public.enquiries WHERE id=$1',[enquiry.id])).rows[0].status,'CONTACTED');
 await db.query("INSERT INTO public.enquiry_tasks(enquiry_id,title,assigned_to,due_at) VALUES($1,'Call buyer',$2,now()-interval '1 hour')",[enquiry.id,admin]);
 await db.exec('RESET ROLE');
 const followup=(await db.query('SELECT public.run_operational_automation() result')).rows[0].result;
 assert.ok(followup.delivered>=1);
 assert.equal((await db.query("SELECT count(*)::int n FROM public.notifications WHERE category='FOLLOWUP_OVERDUE'")).rows[0].n,1);
 // A queued reminder must not outlive the task revision that generated it.
 await db.exec(`SELECT public.queue_admin_event('task:'||id||':'||due_at||':due','FOLLOWUP_DUE','Old reminder','Must be suppressed','/admin/followups',assigned_to) FROM public.enquiry_tasks;
 UPDATE public.enquiry_tasks SET due_at=now()+interval '2 days';`);
 await db.query('SELECT public.process_notification_jobs()');
 assert.equal((await db.query("SELECT count(*)::int n FROM public.notifications WHERE title='Old reminder'")).rows[0].n,0);
 assert.equal((await db.query("SELECT count(*)::int n FROM public.notification_jobs WHERE title='Old reminder' AND status='SKIPPED'")).rows[0].n,1);
 // Force a real delivery failure, observe retry persistence, then remove the fault and recover.
 await db.exec(`CREATE FUNCTION public.fail_test_delivery() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.category='RETRY_TEST' THEN RAISE EXCEPTION 'Injected delivery failure'; END IF; RETURN NEW; END $$;
 CREATE TRIGGER test_failure BEFORE INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.fail_test_delivery();`);
 await db.query("SELECT public.queue_admin_event('retry-test','RETRY_TEST','Retry test','Isolated fixture','/admin/notifications')");
 const retry=(await db.query('SELECT public.process_notification_jobs() result')).rows[0].result;
 assert.equal(retry.failed,1);
 assert.equal((await db.query("SELECT attempts FROM public.notification_jobs WHERE category='RETRY_TEST'")).rows[0].attempts,1);
 assert.equal((await db.query("SELECT count(*)::int n FROM public.notification_attempts WHERE status='FAILED'")).rows[0].n,1);
 await db.exec("DROP TRIGGER test_failure ON public.notifications; UPDATE public.notification_jobs SET due_at=now() WHERE category='RETRY_TEST'");
 const recovered=(await db.query('SELECT public.process_notification_jobs() result')).rows[0].result;
 assert.equal(recovered.delivered,1);
 await db.query('SELECT public.process_notification_jobs()');
 assert.equal((await db.query("SELECT count(*)::int n FROM public.notifications WHERE category='RETRY_TEST'")).rows[0].n,1);
 // Prove a failed audit insert rolls back the status update in the same transaction.
 await db.exec(`CREATE FUNCTION public.fail_test_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='ENQUIRY_UPDATED' THEN RAISE EXCEPTION 'Injected audit failure'; END IF; RETURN NEW; END $$;
 CREATE TRIGGER test_audit_failure BEFORE INSERT ON public.activity_logs FOR EACH ROW EXECUTE FUNCTION public.fail_test_audit();
 SET ROLE authenticated;`);
 await assert.rejects(db.query('SELECT public.update_enquiry($1,$2,$3,$4)',[enquiry.id,'FOLLOW_UP','HIGH',admin]));
 assert.equal((await db.query('SELECT status::text status FROM public.enquiries WHERE id=$1',[enquiry.id])).rows[0].status,'CONTACTED');
 await db.exec('RESET ROLE; DROP TRIGGER test_audit_failure ON public.activity_logs');
 // Terminal failure retains five attempts and produces a system-health event.
 await db.exec(`CREATE TRIGGER test_failure BEFORE INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.fail_test_delivery();`);
 await db.query("SELECT public.queue_admin_event('terminal-test','RETRY_TEST','Terminal failure','Isolated fixture','/admin/notifications')");
 for(let attempt=0;attempt<5;attempt++){
   await db.exec("UPDATE public.notification_jobs SET due_at=now() WHERE event_key LIKE 'terminal-test:%'");
   await db.query('SELECT public.process_notification_jobs()');
 }
 assert.equal((await db.query("SELECT status FROM public.notification_jobs WHERE event_key LIKE 'terminal-test:%'")).rows[0].status,'FAILED');
 assert.equal((await db.query("SELECT attempts FROM public.notification_jobs WHERE event_key LIKE 'terminal-test:%'")).rows[0].attempts,5);
 await db.exec('DROP TRIGGER test_failure ON public.notifications');
 await db.query('SELECT public.process_notification_jobs()');
 assert.equal((await db.query("SELECT count(*)::int n FROM public.notifications WHERE category='SYSTEM_HEALTH'")).rows[0].n,1);
 // Summary schedules are timezone-aware and idempotent within a local date.
 await db.query("INSERT INTO public.notification_preferences(user_id,timezone,summary_hour) VALUES($1,'UTC',extract(hour FROM now())::integer)",[admin]);
 await assert.rejects(db.query("UPDATE public.notification_preferences SET timezone='Not/A_Timezone' WHERE user_id=$1",[admin]));
 await db.query('SELECT public.run_operational_automation()');
 assert.equal((await db.query("SELECT count(*)::int n FROM public.notifications WHERE category='DAILY_SUMMARY'")).rows[0].n,1);
 await db.query('SELECT public.run_operational_automation()');
 assert.equal((await db.query("SELECT count(*)::int n FROM public.notifications WHERE category='DAILY_SUMMARY'")).rows[0].n,1);
 // A non-administrator session cannot read CRM records or invoke admin changes.
 await db.exec("SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000099',false)");
 assert.equal((await db.query('SELECT id FROM public.enquiries')).rows.length,0);
 await assert.rejects(db.query('SELECT public.update_enquiry($1,$2,$3,$4)',[enquiry.id,'FOLLOW_UP','HIGH',admin]));
 await db.exec(`RESET ROLE; SELECT set_config('request.jwt.claim.sub','${admin}',false); SET ROLE authenticated`);
 const {rows:[project]}=await db.query("INSERT INTO public.projects(title,slug,category,status,location,description,is_published) VALUES('Fixture','fixture','PLOTS','UPCOMING','Test only','Isolated test fixture',true) RETURNING id");
 const {rows:[copy]}=await db.query('SELECT * FROM public.duplicate_project($1)',[project.id]);
 assert.equal(copy.is_published,false);assert.notEqual(copy.slug,'fixture');
 await db.query('UPDATE public.projects SET archived_at=now(),is_published=false WHERE id=$1',[project.id]);
 await assert.rejects(db.query('UPDATE public.projects SET is_published=true WHERE id=$1',[project.id]));
 await db.exec('RESET ROLE');
 await db.exec(`SET ROLE anon; SELECT set_config('request.jwt.claim.sub','',false)`);
 await assert.rejects(db.query('SELECT * FROM public.notifications'));
 await assert.rejects(db.query('SELECT public.run_operational_automation()'));
 await db.exec('RESET ROLE');
 const evidence={engine:'PGlite PostgreSQL (isolated in-memory test DB, not deployed Supabase)',newEnquiryExecution:run1,followupExecution:followup,retryFailure:retry,recoveredExecution:recovered,auditRollbackVerified:true,terminalFailureVerified:true,summaryIdempotencyVerified:true,staleReminderSuppressionVerified:true,nonAdminDenied:true,duplicateAndArchiveVerified:true,notifications:(await db.query('SELECT category,title FROM public.notifications')).rows,runs:(await db.query('SELECT delivered,failed FROM public.automation_runs')).rows};
 writeFileSync('docs/execution/evidence/notification-execution.json',JSON.stringify(evidence,null,2));
 } finally { await db.close(); }
});
