import {SAVE_FORMAT_VERSION as EXPECTED_CURRENT_FORMAT} from '../src/saveVersion.js';
import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,restore,encounters} from '../src/game.js';import {encodeSave} from '../src/saveEncoding.js';
import {freshAscentSession,prepareAscentStart,applyAscentStart} from '../src/primeAscentSession.js';import {validateCloudSave,validateCloudSaveVersionTransition} from '../../server/account-core.mjs';
test('format 29 migrates to current format with empty Ascent and preserves source data',()=>{
 const old={...newSave(1),version:29};delete old.primeAscent;const before=structuredClone(old),loaded=restore(old,1);
 assert.equal(loaded.version,EXPECTED_CURRENT_FORMAT);assert.deepEqual(loaded.primeAscent,freshAscentSession());assert.deepEqual(old,before);assert.equal(validateCloudSave(encodeSave(loaded)),null);assert.ok(validateCloudSaveVersionTransition(loaded,old));
});
test('active Ascent snapshots survive campaign encoding and restoration; malformed versions reject',async()=>{
 const save={...newSave(1),primeFrontier:31},state=freshAscentSession(),review=await prepareAscentStart(save,state,'frontier-crown-of-ash','initiate',123,encounters);assert.equal(review.ok,true);
 save.primeAscent=applyAscentStart(save,state,review.token).state;const encoded=encodeSave(save),loaded=restore(JSON.parse(JSON.stringify(encoded)),1);
 assert.deepEqual(loaded.primeAscent,save.primeAscent);assert.equal(validateCloudSave(encoded),null);
 const bad={...save,primeAscent:{...save.primeAscent,version:2}},before=structuredClone(bad);assert.throws(()=>restore(bad,1));assert.ok(validateCloudSave(encodeSave(bad)));assert.deepEqual(bad,before);
});
import {spawnSync} from 'node:child_process';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
import {advanceAscentCheckpoint} from '../src/primeAscentCheckpoint.js';
test('crowded compact campaign resumes identical Ascent state and RNG in a separate process',async()=>{
 const now=1793133000000,save={...heldIdentityCapacityCases().stacked,primeFrontier:31},state=freshAscentSession();
 const members=save.dinos.filter(d=>d.owned).map(d=>d.id);save.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};
 const review=await prepareAscentStart(save,state,'frontier-crown-of-ash','initiate',234,encounters);assert.equal(review.ok,true,review.reason);save.primeAscent=applyAscentStart(save,state,review.token).state;
 const first=await advanceAscentCheckpoint(save.primeAscent.active);assert.equal(first.ok,true);assert.equal(first.checkpoint.battle.ended,false);save.primeAscent.active=first.checkpoint;
 const wall=Date.now(),encoded=encodeSave(save),before=JSON.stringify(encoded),expected=(()=>{const originalNow=Date.now;try{Date.now=()=>wall;return restore(encoded,now);}finally{Date.now=originalNow;}})(),next=await advanceAscentCheckpoint(expected.primeAscent.active);
 const script=`import fs from 'node:fs';import {restore} from ${JSON.stringify(new URL('../src/game.js',import.meta.url).href)};import {advanceAscentCheckpoint} from ${JSON.stringify(new URL('../src/primeAscentCheckpoint.js',import.meta.url).href)};Date.now=()=>${wall};const loaded=restore(JSON.parse(fs.readFileSync(0,'utf8')),${now});console.log(JSON.stringify({loaded,next:await advanceAscentCheckpoint(loaded.primeAscent.active)}));`;
 const child=spawnSync(process.execPath,['--input-type=module','-e',script],{input:before,encoding:'utf8',maxBuffer:4*1024*1024,timeout:30000});assert.equal(child.status,0,child.stderr);
 const result=JSON.parse(child.stdout);assert.deepEqual(result.loaded,expected);assert.deepEqual(result.next,next);assert.equal(JSON.stringify(encoded),before);assert.equal(validateCloudSave(encoded),null);
});
test('oversized compact checkpoint literals reject without changing the imported save',async()=>{
 const save={...newSave(1),primeFrontier:31},state=freshAscentSession(),review=await prepareAscentStart(save,state,'frontier-crown-of-ash','initiate',123,encounters);save.primeAscent=applyAscentStart(save,state,review.token).state;
 const encoded=encodeSave(save);assert.equal(encoded.saveEncoding,4);assert.ok(Array.isArray(encoded.primeAscent.active));
 for(const size of [65537,200000]){
  const bad=structuredClone(encoded);bad.primeAscent.active=[1,{...save.primeAscent.active,padding:'x'.repeat(size)}];const before=JSON.stringify(bad);
  assert.throws(()=>restore(bad,1));assert.ok(validateCloudSave(bad));assert.equal(JSON.stringify(bad),before);
 }
 const badBase=structuredClone(encoded);badBase.primeAscent.origin.battle.units=Array.from({length:129},()=>structuredClone(save.primeAscent.origin.battle.units[0]));badBase.primeAscent.active=[0];const before=JSON.stringify(badBase);
 assert.throws(()=>restore(badBase,1));assert.ok(validateCloudSave(badBase));assert.equal(JSON.stringify(badBase),before);
});
