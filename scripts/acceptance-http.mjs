// Non-destructive HTTP acceptance checks. No valid business records are written.
import { writeFileSync } from 'node:fs';
const base = process.env.ACCEPTANCE_BASE_URL || 'http://localhost:3000';
const results = [];
async function check(name, path, options, expected) {
  const response = await fetch(base + path, { ...options, redirect: 'manual', signal: AbortSignal.timeout(15000) });
  const body = await response.text();
  results.push({ name, path, status: response.status, expected, passed: response.status === expected,
    location: response.headers.get('location'), body: body.startsWith('{') ? JSON.parse(body) : undefined });
}
await check('Malformed enquiry JSON', '/api/enquiries', {method:'POST',body:'{',headers:{'Content-Type':'application/json'}},400);
await check('Empty enquiry validation', '/api/enquiries', {method:'POST',body:'{}',headers:{'Content-Type':'application/json'}},422);
await check('Consent rejected', '/api/enquiries', {method:'POST',body:JSON.stringify({name:'Acceptance QA',email:'qa@example.invalid',phone:'0000000000',message:'Invalid consent test only',enquiryType:'GENERAL',preferredContact:'EMAIL',consent:false}),headers:{'Content-Type':'application/json'}},422);
for (const method of ['GET','POST','PUT','DELETE']) await check('Anonymous project API '+method,'/api/admin/projects',{method,...(method==='GET'?{}:{body:'{}',headers:{'Content-Type':'application/json'}})},401);
for (const method of ['GET','PATCH']) await check('Anonymous enquiry API '+method,'/api/admin/enquiries',{method,...(method==='GET'?{}:{body:'{}',headers:{'Content-Type':'application/json'}})},401);
for (const path of ['/admin/dashboard','/admin/projects','/admin/projects/new','/admin/enquiries']) await check('Protected route '+path,path,{},307);
for (const path of ['/robots.txt','/sitemap.xml','/journal/_placeholder','/projects/anugraham-nagar-1']) await check('Availability '+path,path,{},200);
writeFileSync('docs/acceptance/evidence/http-checks.json',JSON.stringify({base,results},null,2));
console.log(JSON.stringify(results,null,2));
process.exitCode=results.every(x=>x.passed)?0:1;
