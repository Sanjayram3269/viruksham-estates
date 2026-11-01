import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteOrigin,pageMetadata } from '../lib/seo.ts';
test('canonical metadata follows only the configured approved HTTPS origin',()=>{
 const original=process.env.NEXT_PUBLIC_SITE_URL;
 try {
  delete process.env.NEXT_PUBLIC_SITE_URL;
  assert.equal(siteOrigin(),undefined);
  assert.equal(pageMetadata('Title','Description','/projects').alternates,undefined);
  process.env.NEXT_PUBLIC_SITE_URL='https://approved.example.invalid/';
  assert.equal(pageMetadata('Title','Description','/projects').alternates.canonical,'https://approved.example.invalid/projects');
  for(const value of ['http://example.invalid','https://user:secret@example.invalid','invalid']){process.env.NEXT_PUBLIC_SITE_URL=value;assert.equal(siteOrigin(),undefined);}
 } finally {if(original===undefined)delete process.env.NEXT_PUBLIC_SITE_URL;else process.env.NEXT_PUBLIC_SITE_URL=original;}
});
