import { test } from 'node:test';
import assert from 'node:assert/strict';
import { integrationBlockReason } from './integration-config.mjs';
test('integration writes require credentials, isolation declaration and explicit target',()=>{
 assert.match(integrationBlockReason({}),/credentials|KEY/);
 const keys={TEST_SUPABASE_ANON_KEY:'test',TEST_SUPABASE_SERVICE_KEY:'test'};
 assert.match(integrationBlockReason(keys),/ISOLATED/);
 assert.match(integrationBlockReason({...keys,TEST_SUPABASE_ISOLATED:'true'}),/URL/);
 assert.equal(integrationBlockReason({...keys,TEST_SUPABASE_ISOLATED:'true',TEST_SUPABASE_URL:'http://127.0.0.1:54321'}),false);
 assert.match(integrationBlockReason({...keys,TEST_SUPABASE_ISOLATED:'true',TEST_SUPABASE_URL:'https://production.supabase.co'}),/REF/);
 assert.match(integrationBlockReason({...keys,TEST_SUPABASE_ISOLATED:'true',TEST_SUPABASE_URL:'https://production.supabase.co',TEST_SUPABASE_PROJECT_REF:'production',PRODUCTION_SUPABASE_URL:'https://production.supabase.co'}),/production/);
});
