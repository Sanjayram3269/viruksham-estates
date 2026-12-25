import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const OPERATIONAL_TABLES = [
  'enquiry_rate_windows',
  'enquiry_notes',
  'enquiry_tasks',
  'notification_preferences',
  'business_settings',
  'notification_jobs',
  'notifications',
  'notification_attempts',
  'automation_runs',
];
const ADMIN_ID = '00000000-0000-4000-8000-000000000001';
const NONADMIN_ID = '00000000-0000-4000-8000-000000000099';


async function createIsolatedDatabase({ throughMigration = null } = {}) {
  const db = new PGlite();

  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    ALTER ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY, email text);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT nullif(current_setting('request.jwt.claim.role',true),'') $$;
    GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
    GRANT EXECUTE ON FUNCTION auth.uid(), auth.role() TO anon, authenticated, service_role;`);

  const migrationFiles = readdirSync('supabase/migrations')
    .filter((file) => file.endsWith('.sql'))
    .sort()
    .filter((file) => !throughMigration || file.localeCompare(throughMigration) <= 0);

  for (const file of migrationFiles) {
    await db.exec(readFileSync(`supabase/migrations/${file}`, 'utf8'));
  }

  // The non-admin account has an auth user but no profile row, so is_admin() is false.
  await db.exec(`INSERT INTO auth.users VALUES
      ('${ADMIN_ID}','admin@example.invalid'),
      ('${NONADMIN_ID}','user@example.invalid');
    SELECT set_config('request.jwt.claim.role','service_role',false);
    INSERT INTO public.profiles(id,email,full_name,role) VALUES
      ('${ADMIN_ID}','admin@example.invalid','Test Admin','admin');
    SELECT set_config('request.jwt.claim.role','',false);`);

  return db;
}


test('migration 008 hardening: table privileges, definer search_path, execution rights and public flow', async () => {
  const db = await createIsolatedDatabase();
  try {
    // 1. No privileges for PUBLIC or anon on any new operational table.
    const acl = await db.query(
      `SELECT c.relname, coalesce(r.rolname, 'PUBLIC') AS grantee, a.privilege_type
       FROM pg_class c
       CROSS JOIN LATERAL aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
       LEFT JOIN pg_roles r ON r.oid = a.grantee
       WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
         AND c.relname = ANY($1)
         AND (a.grantee = 0 OR r.rolname = 'anon')`,
      [OPERATIONAL_TABLES],
    );
    assert.deepEqual(acl.rows, [], 'PUBLIC and anon must have no table privileges');

for (const table of OPERATIONAL_TABLES) {
  const { rows } = await db.query(
    `SELECT has_table_privilege('anon', $1, 'SELECT,INSERT,UPDATE,DELETE') AS anon_any,
            has_table_privilege('service_role', $1, 'SELECT,INSERT,UPDATE,DELETE') AS service_all`,
    [`public.${table}`],
  );

  assert.equal(rows[0].anon_any, false, `anon must not use ${table}`);

  const protectedTables = [
  'enquiry_rate_windows',
  'enquiry_notes',
  'enquiry_tasks',
  'notification_preferences',
  'business_settings',
  'notification_jobs',
  'notifications',
  'notification_attempts',
  'automation_runs',
];

assert.equal(
  rows[0].service_all,
  !protectedTables.includes(table),
  protectedTables.includes(table)
    ? `service_role must not receive direct access to protected table ${table}`
    : `service_role needs access to ${table}`,
);
}


    // 2. Authenticated keeps only intended grants.
    const grants = await db.query(`SELECT
      has_table_privilege('authenticated','public.enquiry_notes','INSERT') AS notes_insert,
      has_table_privilege('authenticated','public.enquiry_notes','UPDATE') AS notes_update,
      has_table_privilege('authenticated','public.enquiry_notes','DELETE') AS notes_delete,
      has_table_privilege('authenticated','public.enquiry_tasks','DELETE') AS tasks_delete,
      has_table_privilege('authenticated','public.notifications','INSERT') AS notifications_insert,
      has_table_privilege('authenticated','public.notifications','DELETE') AS notifications_delete,
      has_column_privilege('authenticated','public.notifications','read_at','UPDATE') AS notifications_read_update,
      has_column_privilege('authenticated','public.notifications','title','UPDATE') AS notifications_title_update,
      has_table_privilege('authenticated','public.enquiry_rate_windows','SELECT') AS rate_select,
      has_table_privilege('authenticated','public.business_settings','UPDATE') AS settings_update`);
    assert.deepEqual(grants.rows[0], {
      notes_insert: true,
      notes_update: false,
      notes_delete: false,
      tasks_delete: false,
      notifications_insert: false,
      notifications_delete: false,
      notifications_read_update: true,
      notifications_title_update: false,
      rate_select: false,
      settings_update: true,
    });

    // 3. Security-definer functions pin search_path; internal queue and worker rights are closed.
    const definer = await db.query(`SELECT p.proname, p.prosecdef, array_to_string(p.proconfig, ',') AS config
      FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND p.proname = ANY($1) ORDER BY p.proname`, [[
      'protect_enquiry_submission', 'queue_admin_event', 'record_operational_change', 'process_notification_jobs', 'run_operational_automation',
    ]]);
    assert.equal(definer.rows.length, 5);
    for (const row of definer.rows) {
      assert.equal(row.prosecdef, true, `${row.proname} must be SECURITY DEFINER`);
      assert.match(row.config || '', /search_path=public,\s*pg_temp/, `${row.proname} must pin search_path`);
    }
    const fnRights = await db.query(`SELECT
      has_function_privilege('anon','public.run_operational_automation()','EXECUTE') AS anon_run,
      has_function_privilege('authenticated','public.run_operational_automation()','EXECUTE') AS auth_run,
      has_function_privilege('service_role','public.run_operational_automation()','EXECUTE') AS service_run,
      has_function_privilege('anon','public.process_notification_jobs(integer)','EXECUTE') AS anon_process,
      has_function_privilege('authenticated','public.process_notification_jobs(integer)','EXECUTE') AS auth_process,
      has_function_privilege('service_role','public.process_notification_jobs(integer)','EXECUTE') AS service_process,
      has_function_privilege('anon','public.queue_admin_event(text,text,text,text,text,uuid,text)','EXECUTE') AS anon_queue,
      has_function_privilege('authenticated','public.queue_admin_event(text,text,text,text,text,uuid,text)','EXECUTE') AS auth_queue,
      has_function_privilege('service_role','public.queue_admin_event(text,text,text,text,text,uuid,text)','EXECUTE') AS service_queue,
      has_function_privilege('anon','public.protect_enquiry_submission()','EXECUTE') AS anon_trigger,
      has_function_privilege('authenticated','public.record_operational_change()','EXECUTE') AS auth_trigger,
      has_function_privilege('authenticated','public.update_enquiry(uuid,text,text,uuid)','EXECUTE') AS auth_update_enquiry,
      has_function_privilege('anon','public.update_enquiry(uuid,text,text,uuid)','EXECUTE') AS anon_update_enquiry,
      has_function_privilege('authenticated','public.duplicate_project(uuid)','EXECUTE') AS auth_duplicate,
      has_function_privilege('anon','public.duplicate_project(uuid)','EXECUTE') AS anon_duplicate`);
    assert.deepEqual(fnRights.rows[0], {
      anon_run: false,
      auth_run: false,
      service_run: true,
      anon_process: false,
      auth_process: false,
      service_process: true,
      anon_queue: false,
      auth_queue: false,
      service_queue: false,
      anon_trigger: false,
      auth_trigger: false,
      auth_update_enquiry: true,
      anon_update_enquiry: false,
      auth_duplicate: true,
      anon_duplicate: false,
    });

    // 4. Admin can use settings and create a published project.
    await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${ADMIN_ID}',false);`);
    const settings = await db.query(`UPDATE public.business_settings SET business_name='Rehearsal Estates', public_email='hello@example.invalid' WHERE id=true RETURNING business_name`);
    assert.equal(settings.rows[0].business_name, 'Rehearsal Estates');
    const { rows: [project] } = await db.query(`INSERT INTO public.projects(title,slug,category,status,location,description,is_published) VALUES('Rehearsal Project','rehearsal-project','PLOTS','UPCOMING','Test only','Isolated rehearsal project',true) RETURNING id`);
    await db.query(`UPDATE public.projects SET archived_at=now(), is_published=false WHERE id=$1`, [project.id]);
    await db.exec('RESET ROLE;');

    // 5. Non-admin authenticated user gets no rows and no admin RPC access.
    await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${NONADMIN_ID}',false);`);
    assert.equal((await db.query('SELECT id FROM public.enquiry_tasks')).rows.length, 0);
    assert.equal((await db.query('SELECT id FROM public.notifications')).rows.length, 0);
    const blocked = await db.query('UPDATE public.business_settings SET business_name=$1 WHERE id=true RETURNING id', ['Blocked']);
    assert.equal(blocked.rows.length, 0);
    await assert.rejects(db.query(`INSERT INTO public.enquiry_tasks(enquiry_id,title,due_at) VALUES('00000000-0000-4000-8000-000000000201','Blocked task',now())`));
    await assert.rejects(db.query(`SELECT public.update_enquiry('00000000-0000-4000-8000-000000000201','CONTACTED','HIGH',NULL)`));
    await db.exec('RESET ROLE;');

    // 6. Public anon flow: validation, rate limit and archived-project rejection.
    await db.exec(`SET ROLE anon; SELECT set_config('request.jwt.claim.sub','',false);`);
    await assert.rejects(
      db.query(`INSERT INTO public.enquiries(name,email,phone,message,enquiry_type,preferred_contact,consent) VALUES('QA','bad@example.invalid','12345','Valid message body here','GENERAL','EMAIL',true)`),
      /Invalid enquiry fields/,
    );
    await assert.rejects(
      db.query(`INSERT INTO public.enquiries(name,email,phone,message,enquiry_type,preferred_contact,consent,project_id) VALUES('QA','arch@example.invalid','+919876500001','Valid message body here','PROJECT','EMAIL',true,$1)`, [project.id]),
      /not accepting public enquiries/,
    );
    for (let i = 0; i < 5; i++) {
      // No RETURNING: anon has INSERT only, like the app route.
      await db.query(`INSERT INTO public.enquiries(name,email,phone,message,enquiry_type,preferred_contact,consent) VALUES('Public Visitor','rate@example.invalid','+919876500002','Rate limit rehearsal message','GENERAL','EMAIL',true)`);
    }
    await assert.rejects(
      db.query(`INSERT INTO public.enquiries(name,email,phone,message,enquiry_type,preferred_contact,consent) VALUES('Public Visitor','rate@example.invalid','+919876500002','Rate limit rehearsal message','GENERAL','EMAIL',true)`),
      /Too many enquiries/,
    );
    for (const table of ['enquiry_tasks', 'business_settings', 'notifications', 'notification_jobs', 'enquiry_rate_windows']) {
      await assert.rejects(db.query(`SELECT * FROM public.${table}`), /permission denied/, `anon must not read ${table}`);
    }
    await assert.rejects(db.query('SELECT public.run_operational_automation()'), /permission denied/);
    await db.exec('RESET ROLE;');

    // 7. Admin tasks/notes and service-role worker execution.
    await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${ADMIN_ID}',false);`);
    const { rows: [enquiry] } = await db.query(`SELECT id FROM public.enquiries ORDER BY created_at LIMIT 1`);
    await db.query(`INSERT INTO public.enquiry_notes(enquiry_id,author_id,body) VALUES($1,$2,'Rehearsal internal note')`, [enquiry.id, ADMIN_ID]);
    await assert.rejects(db.query(`UPDATE public.enquiry_notes SET body='Changed' WHERE enquiry_id=$1`, [enquiry.id]), /permission denied/);
    await db.query(`INSERT INTO public.enquiry_tasks(enquiry_id,title,assigned_to,due_at) VALUES($1,'Rehearsal follow-up',$2,now()+interval '1 hour')`, [enquiry.id, ADMIN_ID]);
    await db.query(`SELECT public.update_enquiry($1,'CONTACTED','NORMAL',NULL)`, [enquiry.id]);
    await db.exec('RESET ROLE;');

    await db.exec('SET ROLE service_role;');
    const run = await db.query('SELECT public.run_operational_automation() AS result');
    assert.ok(run.rows[0].result?.run_id, 'service_role must run the worker');
    await assert.rejects(db.query('SELECT public.queue_admin_event($1,$2,$3,$4,$5)', ['direct-service-call', 'TEST', 'Title', 'Body', '/admin/notifications']), /permission denied/);
    await db.exec('RESET ROLE;');

    const summary = await db.query(`SELECT
      (SELECT count(*)::int FROM public.enquiry_notes) AS notes,
      (SELECT count(*)::int FROM public.enquiry_tasks) AS tasks,
      (SELECT count(*)::int FROM public.notification_jobs) AS jobs,
      (SELECT count(*)::int FROM public.notifications) AS notifications,
      (SELECT count(*)::int FROM public.automation_runs) AS runs`);
    assert.ok(summary.rows[0].notes >= 1 && summary.rows[0].tasks >= 1 && summary.rows[0].jobs >= 1 && summary.rows[0].notifications >= 1 && summary.rows[0].runs >= 1);
  } finally {
    await db.close();
  }
});

test('rollback-008 rehearsal in an isolated database preserves base schema and data', async () => {
  const db = await createIsolatedDatabase({
  throughMigration: '20261102000008_operations.sql',
});
  try {
    await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${ADMIN_ID}',false);`);
    const { rows: [project] } = await db.query(`INSERT INTO public.projects(title,slug,category,status,location,description,is_published) VALUES('Base Project','base-project','PLOTS','UPCOMING','Test only','Base project before rollback',true) RETURNING id`);
    await db.query(`INSERT INTO public.project_media(project_id,media_type,url) VALUES($1,'cover','https://example.invalid/cover.jpg')`, [project.id]);
    await db.exec('RESET ROLE;');
    const { rows: [enquiry] } = await db.query(`INSERT INTO public.enquiries(name,email,phone,message,enquiry_type,preferred_contact,consent,project_id) VALUES('Base Lead','base@example.invalid','+919876500010','Enquiry created before rollback','GENERAL','EMAIL',true,$1) RETURNING id`, [project.id]);
    await db.query(`INSERT INTO public.activity_logs(action,target_table,target_id) VALUES('BASE_EVENT','projects',$1)`, [project.id]);

    await db.exec(readFileSync('supabase/operations/rollback-008.sql', 'utf8'));

    const tables = await db.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name = ANY($1)`, [OPERATIONAL_TABLES]);
    assert.equal(tables.rows.length, 0, 'all new operational tables must be removed');
    const fns = await db.query(`SELECT proname FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname = ANY($1)`, [[
      'protect_enquiry_submission', 'queue_admin_event', 'record_operational_change', 'process_notification_jobs', 'run_operational_automation', 'update_enquiry', 'duplicate_project', 'valid_timezone',
    ]]);
    assert.equal(fns.rows.length, 0, 'all migration 008 functions must be removed');
    const columns = await db.query(`SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public' AND
      (table_name='projects' AND column_name IN ('archived_at','model_url')) OR
      (table_name='enquiries' AND column_name IN ('priority','assigned_to','source'))`);
    assert.equal(columns.rows.length, 0, 'added columns must be removed');
    const triggers = await db.query(`SELECT tgname FROM pg_trigger WHERE NOT tgisinternal AND tgname = ANY($1)`, [[
      'validate_public_enquiry', 'enquiry_audit', 'project_audit', 'note_audit', 'task_audit',
    ]]);
    assert.equal(triggers.rows.length, 0, 'migration 008 triggers must be removed');

    const policy = await db.query(`SELECT with_check FROM pg_policies WHERE schemaname='public' AND tablename='enquiries' AND policyname='Anyone may submit an enquiry with consent'`);
    assert.equal(policy.rows.length, 1);
    assert.match(String(policy.rows[0].with_check), /consent = true/);

    const kept = await db.query(`SELECT
      (SELECT count(*)::int FROM public.projects WHERE id=$1) AS projects,
      (SELECT count(*)::int FROM public.enquiries WHERE id=$2) AS enquiries,
      (SELECT count(*)::int FROM public.project_media WHERE project_id=$1) AS media,
      (SELECT count(*)::int FROM public.activity_logs WHERE action='BASE_EVENT') AS base_events`, [project.id, enquiry.id]);
    assert.deepEqual(kept.rows[0], { projects: 1, enquiries: 1, media: 1, base_events: 1 });

    // Enum labels remain (PostgreSQL cannot drop a single label), which is harmless.
    const enumRows = await db.query(`SELECT unnest(enum_range(NULL::public.enquiry_status))::text AS label`);
    assert.ok(enumRows.rows.some((row) => row.label === 'FOLLOW_UP'));

    // Base public flow works again under the original policy, with no rate-limit trigger.
    await db.exec(`SET ROLE anon; SELECT set_config('request.jwt.claim.sub','',false);`);
    for (let i = 0; i < 7; i++) {
      await db.query(`INSERT INTO public.enquiries(name,email,phone,message,enquiry_type,preferred_contact,consent) VALUES('After Rollback','after@example.invalid','+919876500020','Enquiry after rollback test','GENERAL','EMAIL',true)`);
    }
    const publicProjects = await db.query('SELECT id FROM public.projects WHERE is_published=true');
    assert.ok(publicProjects.rows.length >= 1);
    await db.exec('RESET ROLE;');
  } finally {
    await db.close();
  }
});
