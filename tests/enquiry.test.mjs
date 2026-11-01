import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enquirySchema } from '../lib/validations/enquiry.ts';
import { consumeEnquiryLimit } from '../lib/enquiries/rate-limit.ts';
const valid={name:'Test buyer',email:'buyer@example.invalid',phone:'+91 98765 43210',message:'Please share project information.',enquiryType:'GENERAL',preferredContact:'EMAIL',consent:true};
test('normalizes phone formatting and rejects invalid contact values',()=>{
 assert.equal(enquirySchema.parse(valid).phone,'+919876543210');
 for(const phone of ['0000000000','1111111111','123','letters12345','+1234567890123456']) assert.equal(enquirySchema.safeParse({...valid,phone}).success,false,phone);
 assert.equal(enquirySchema.safeParse({...valid,consent:false}).success,false);
 assert.equal(enquirySchema.safeParse({...valid,message:' '.repeat(20)}).success,false);
});
test('submission window limits attempts and expires correctly',()=>{
 const key=crypto.randomUUID();
 for(let i=0;i<5;i++) assert.equal(consumeEnquiryLimit(key,1000),true);
 assert.equal(consumeEnquiryLimit(key,1001),false);
 assert.equal(consumeEnquiryLimit(key,1000+15*60_000),true);
});
