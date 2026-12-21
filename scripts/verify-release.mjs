import { writeFileSync } from 'node:fs';
const base=process.env.ACCEPTANCE_BASE_URL||'http://localhost:3001';
const checks=[];
const runAddress=`2001:db8:${crypto.randomUUID().slice(0,4)}:${crypto.randomUUID().slice(0,4)}::42`;
async function check(name,path,expected,options={}){
 const response=await fetch(base+path,{...options,redirect:'manual',signal:AbortSignal.timeout(20000)});
 checks.push({name,path,expected,status:response.status,passed:expected===response.status,redirect:response.headers.get('location')});
}
for(const path of ['/','/about','/projects','/journal','/contact','/founder-journey','/robots.txt','/sitemap.xml','/opengraph-image'])await check('Public availability',path,200);
for(const path of ['/projects/not-a-published-project','/journal/not-a-published-article'])await check('Unavailable content stays private',path,404);
for(const path of ['/admin/dashboard','/admin/projects','/admin/projects/new','/admin/enquiries','/admin/followups','/admin/notifications','/admin/settings','/admin/analytics','/admin/journal','/admin/content'])await check('Protected route',path,307);
for(const path of ['/api/admin/projects','/api/admin/enquiries','/api/admin/operations','/api/admin/journal','/api/admin/projects/media'])await check('Anonymous read denied',path,401);
for(const path of ['/api/admin/projects/actions','/api/admin/operations','/api/admin/journal','/api/admin/projects/media'])await check('Anonymous write denied',path,401,{method:'POST',body:'{}',headers:{'Content-Type':'application/json'}});
const post=body=>({method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json','x-forwarded-for':runAddress}});
const form={name:'Acceptance fixture',email:'test@example.invalid',phone:'+12025550199',message:'Validation only. Never stored.',enquiryType:'GENERAL',preferredContact:'EMAIL',consent:true};
await check('Invalid phone rejected','/api/enquiries',422,post({...form,phone:'0000000000'}));
await check('Honeypot rejected','/api/enquiries',422,post({...form,website:'bot.example'}));
await check('Project required for project enquiry','/api/enquiries',422,post({...form,enquiryType:'PROJECT'}));
await check('Consent rejected','/api/enquiries',422,post({...form,consent:false}));
await check('Cross-origin rejected','/api/enquiries',403,{...post(form),headers:{...post(form).headers,origin:'https://example.invalid'}});
await check('Oversized payload rejected','/api/enquiries',413,post({...form,message:'x'.repeat(20000)}));
await check('Fifth invalid attempt rejected','/api/enquiries',422,post({}));
await check('Rate limit enforced','/api/enquiries',429,post({}));
writeFileSync('docs/execution/evidence/http-release.json',JSON.stringify({base,date:new Date().toISOString(),checks},null,2));
console.log(`${checks.filter(x=>x.passed).length}/${checks.length} checks passed`);
for(const c of checks.filter(x=>!x.passed))console.error(c);
process.exitCode=checks.every(x=>x.passed)?0:1;
