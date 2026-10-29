import test from 'node:test';
import assert from 'node:assert/strict';
import {battleResultView} from '../src/battleResultView.js';
const encounter={reward:999999,essence:777,shards:555,boss:true},won={ended:true,victory:true};
test('Trial and Frontier results use recorded payouts instead of source encounter rewards',()=>{
 const trial={...won,primeTrialId:'rank-1',trialReward:{bones:12,essence:3,shards:4},trialFirstClear:true},before=JSON.stringify(trial);
 assert.deepEqual(battleResultView(trial,encounter).reward,{bones:12,essence:3,shards:4});assert.equal(JSON.stringify(trial),before);
 assert.deepEqual(battleResultView({...won,primeFrontierId:'frontier-1',frontierReward:{bones:21,essence:6,shards:8},frontierFirstClear:true},encounter).reward,{bones:21,essence:6,shards:8});
});
test('zero repeat receipts remain zero and missing receipts never invent standard rewards',()=>{
 for(const kind of ['primeTrial','primeFrontier']){const key=kind==='primeTrial'?'trialReward':'frontierReward',combat={...won,[kind+'Id']:'held'};
  assert.equal(battleResultView(combat,encounter).reward,null);assert.deepEqual(battleResultView({...combat,[key]:{bones:0,essence:0,shards:0}},encounter).reward,{bones:0,essence:0,shards:0});}
});
test('route and Ancient cargo remain held, and defeats never present wallet receipts',()=>{
 for(const extra of [{ancientRunId:'a'},{dungeonRunId:'d',dungeonStatus:'ready'},{operationId:'o',operationCargo:{bones:37}}]){const view=battleResultView({...won,...extra},encounter);assert.equal(view.reward,null);assert.match(view.note,/collect|extract/i);}
 assert.equal(battleResultView({...won,victory:false},encounter).reward,null);assert.equal(battleResultView({ended:false},encounter),null);
});
test('campaign results retain their base plus first-clear receipt and exact loot references',()=>{
 const loot=[{uid:'exact',baseId:'held-item'}],view=battleResultView({...won,firstClearReward:{bones:1,essence:2,shards:3},lootDrops:loot},encounter);
 assert.deepEqual(view.reward,{bones:1000000,essence:779,shards:558});assert.equal(view.loot,loot);
});
