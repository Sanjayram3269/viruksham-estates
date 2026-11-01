import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectPayload } from '../lib/validations/project.ts';
const valid={title:'Test project',category:'PLOTS',status:'UPCOMING',location:'Test location',description:'Approved project description'};
test('project payload restricts lifecycle values, content lengths and coordinates',()=>{
 assert.equal(projectPayload.safeParse(valid).success,true);
 assert.equal(projectPayload.safeParse({...valid,status:'FAKE'}).success,false);
 assert.equal(projectPayload.safeParse({...valid,coordinates:{lat:100,lng:0}}).success,false);
 assert.equal(projectPayload.safeParse({...valid,description:'x'.repeat(10001)}).success,false);
 assert.equal(projectPayload.safeParse({...valid,slug:'unsafe/slug'}).success,false);
});
