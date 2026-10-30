import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,restore,encounters} from '../src/game.js';import {encodeSave} from '../src/saveEncoding.js';
import {freshAscentSession,prepareAscentStart,applyAscentStart} from '../src/primeAscentSession.js';import {validateCloudSave,validateCloudSaveVersionTransition} from '../../server/account-core.mjs';
test('format 29 migrates to 30 with empty Ascent and preserves source data',()=>{
 const old={...newSave(1),version:29};delete old.primeAscent;const before=structuredClone(old),loaded=restore(old,1);
 assert.equal(loaded.version,30);assert.deepEqual(loaded.primeAscent,freshAscentSession());assert.deepEqual(old,before);assert.equal(validateCloudSave(encodeSave(loaded)),null);assert.ok(validateCloudSaveVersionTransition(loaded,old));
});
test('active Ascent snapshots survive campaign encoding and restoration; malformed versions reject',async()=>{
 const save={...newSave(1),primeFrontier:31},state=freshAscentSession(),review=await prepareAscentStart(save,state,'frontier-crown-of-ash','initiate',123,encounters);assert.equal(review.ok,true);
 save.primeAscent=applyAscentStart(save,state,review.token).state;const encoded=encodeSave(save),loaded=restore(JSON.parse(JSON.stringify(encoded)),1);
 assert.deepEqual(loaded.primeAscent,save.primeAscent);assert.equal(validateCloudSave(encoded),null);
 const bad={...save,primeAscent:{...save.primeAscent,version:2}},before=structuredClone(bad);assert.throws(()=>restore(bad,1));assert.ok(validateCloudSave(encodeSave(bad)));assert.deepEqual(bad,before);
});
