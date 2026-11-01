import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { integrationBlockReason } from './integration-config.mjs';
import { createHash } from 'node:crypto';
const base = process.env.TEST_APP_URL;
const reason = integrationBlockReason() || (!base && 'BLOCKED: TEST_APP_URL must point to the running isolated-test application');
const apiTest = (name, fn) => test(name, { skip: reason }, fn);
async function cookiesFor(email, password) {
  assert.ok(email && password, 'Explicit test-user credentials are required');
  const cookies = new Map();
  const client = createServerClient(process.env.TEST_SUPABASE_URL, process.env.TEST_SUPABASE_ANON_KEY, {
    cookies: { getAll: () => [...cookies].map(([name,value])=>({name,value})), setAll: values => values.forEach(x=>cookies.set(x.name,x.value)) },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  assert.ifError(error);
  return [...cookies].map(([name,value])=>`${name}=${value}`).join('; ');
}
async function request(method, cookie, body) {
  const response = await fetch(`${base}/api/admin/projects`, {method, headers: {'Content-Type':'application/json', ...(cookie?{cookie}:{})}, ...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:'error'});
  return {status:response.status,body:await response.json()};
}
apiTest('anonymous requests cannot list, create, edit or delete projects', async()=>{
  for(const method of ['GET','POST','PUT','DELETE']) assert.equal((await request(method,'',method==='GET'?undefined:{})).status,401);
});
apiTest('authenticated non-administrator is denied all project operations', async()=>{
  const cookie=await cookiesFor(process.env.TEST_NONADMIN_EMAIL,process.env.TEST_NONADMIN_PASSWORD);
  for(const method of ['GET','POST','PUT','DELETE']) assert.equal((await request(method,cookie,method==='GET'?undefined:{})).status,401);
});
apiTest('administrator validation and persisted project lifecycle', async(t)=>{
  const cookie=await cookiesFor(process.env.TEST_ADMIN_EMAIL,process.env.TEST_ADMIN_PASSWORD);
  const service=createClient(process.env.TEST_SUPABASE_URL,process.env.TEST_SUPABASE_SERVICE_KEY,{auth:{persistSession:false}});
  const listed=await request('GET',cookie); assert.equal(listed.status,200);
  assert.equal(listed.body.integrationTestTarget,createHash('sha256').update(process.env.TEST_SUPABASE_URL).digest('hex'),'Start the test app with APP_INTEGRATION_TEST_MODE=true and the same isolated Supabase URL; no write is permitted otherwise');
  const {data: projects,error}=await service.from('projects').select('id'); assert.ifError(error);
  assert.deepEqual(listed.body.projects.map(x=>x.id).sort(),projects.map(x=>x.id).sort(),'Application must use the isolated database');
  assert.equal((await request('POST',cookie,{})).status,400);
  const slug=`acceptance-${crypto.randomUUID()}`;
  const created=await request('POST',cookie,{title:'Isolated acceptance fixture',slug,category:'PLOTS',status:'UPCOMING',description:'Disposable test fixture',location:'Test only'});
  assert.equal(created.status,201); const id=created.body.project.id;
  t.after(async()=>{const {error}=await service.from('projects').delete().eq('id',id);assert.ifError(error);});
  assert.equal(created.body.project.is_published,false);
  assert.equal((await request('POST',cookie,{title:'Duplicate',slug})).status,400);
  const changed=await request('PUT',cookie,{id,title:'Updated fixture',slug,category:'PLOTS',status:'UPCOMING',description:'Updated fixture',location:'Test only',is_published:true}); assert.equal(changed.status,200);
  const {data:saved,error:readError}=await service.from('projects').select('title,is_published').eq('id',id).single();
  assert.ifError(readError);assert.equal(saved.title,'Updated fixture');assert.equal(saved.is_published,true);
  assert.equal((await request('DELETE',cookie,{projectId:id})).status,200);
  const {data:deleted,error:deleteError}=await service.from('projects').select('id').eq('id',id);assert.ifError(deleteError);assert.equal(deleted.length,0);
});
