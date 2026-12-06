import test from 'node:test';
import assert from 'node:assert/strict';
import {riftRoutes,riftThreat} from '../src/ancientRiftRoutes.js';

test('Rift routes are reproducible, branch without duplicates and force every fifth Guardian',()=>{
 const found=new Set();
 for(let depth=0;depth<100;depth++){
  const route=riftRoutes(901,depth);
  assert.deepEqual(route,riftRoutes(901,depth));
  assert.equal(new Set(route).size,route.length);
  if((depth+1)%5===0)assert.deepEqual(route,['guardian']);
  else assert.equal(route.length,2);
  route.forEach(value=>found.add(value));
 }
 assert.deepEqual([...found].sort(),['battle','elite','event','fossil','guardian','rest']);
 assert.ok(riftThreat(10,'guardian')>riftThreat(10,'elite'));
 assert.ok(riftThreat(10,'elite')>riftThreat(9,'elite'));
 assert.ok(riftThreat(251,'battle')>riftThreat(250,'battle'));
});
