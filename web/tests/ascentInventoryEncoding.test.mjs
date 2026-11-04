import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';import{encodeSave,decodeSave}from '../src/saveEncoding.js';import{freshAscentSession,prepareAscentStart,applyAscentStart}from '../src/primeAscentSession.js';
test('compact inventory retains absent/false/true locks and extra fields without repairing malformed rows',async()=>{
 const save={...newSave(1),primeFrontier:31},state=freshAscentSession(),review=await prepareAscentStart(save,state,'frontier-crown-of-ash','initiate',123,encounters);save.primeAscent=applyAscentStart(save,state,review.token).state;
 const item={uid:'owned-one',baseId:'test-item',level:10,obtainedAt:123};save.inventory.items=[item,{...item,uid:'two',locked:false},{...item,uid:'three',locked:true},{...item,uid:'four',extra:{kept:true}}];const original=structuredClone(save),encoded=encodeSave(save);
 assert.equal(encoded.saveEncoding,3);assert.equal(encoded.inventory.items[0].length,4);assert.equal(encoded.inventory.items[1].length,5);assert.deepEqual(encoded.inventory.items[3],save.inventory.items[3]);assert.deepEqual(decodeSave(encoded),save);assert.deepEqual(save,original);
 for(const row of [[],[1,2,3],[1,2,3,4,5,6]]){const bad=structuredClone(encoded);bad.inventory.items[0]=row;assert.throws(()=>decodeSave(bad));}
 const malformed=structuredClone(save);malformed.inventory.items[0]=['id','base',1,123];assert.deepEqual(encodeSave(malformed),malformed);
});
