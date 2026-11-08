import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';
import {prepareSweepQueue,settleSweepQueue} from '../src/sweepQueue.js';

const now=1793600000000;
const encounter=encounters[0];
const batches=[2,5,10].map(count=>({count,drops:[]}));
const fixture=stamina=>({...newSave(now),stage:2,stamina:{value:stamina,updatedAt:now}});

test('mixed sweep batches settle all runs, stamina and contract progress',()=>{
 const result=settleSweepQueue(fixture(17),encounter,batches,now);
 assert.equal(result.ok,true);
 assert.equal(result.save.stamina.value,0);
 assert.equal(result.save.wins,17);
 assert.equal(result.save.daily.sweepRuns,17);
 assert.equal(result.bones,17*encounter.reward);
});

test('a shortfall in the final sweep batch leaves the original save untouched',()=>{
 const save=fixture(16);
 const before=structuredClone(save);
 assert.equal(settleSweepQueue(save,encounter,batches,now).ok,false);
 assert.deepEqual(save,before);
});

test('sweep plans reject unsupported sizes and more than five batches',()=>{
 assert.equal(prepareSweepQueue(encounter,[3],now),null);
 assert.equal(prepareSweepQueue(encounter,[2,2,2,2,2,2],now),null);
 assert.deepEqual(prepareSweepQueue(encounter,[2,5,10],now).map(batch=>batch.count),[2,5,10]);
});
