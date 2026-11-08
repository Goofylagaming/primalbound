import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave, encounters} from '../src/game.js';
import {awardCampaignVictory} from '../src/campaignRewards.js';
import {campaignAutoNext} from '../src/combatV2.js';
import {inventoryCapacity} from '../src/facilityState.js';

const now=1793600000000;
function fixture(){
 const save=newSave(now);
 const encounter=encounters[0];
 const battle={ended:true,victory:true,index:encounter.global,units:save.active.map(id=>({id}))};
 const settle=state=>awardCampaignVictory(state,encounter,battle,[],now);
 return {save,settle};
}

test('Auto Growth buys the whole pack upgrade only when the Bones reserve is covered',()=>{
 const {save,settle}=fixture();
 const baseline=settle(save);
 const cost=330;
 const reserve=baseline.bones-cost;
 const funded=settle({...save,journeyGrowthReserve:reserve});
 assert.equal(funded.bones,reserve);
 assert.deepEqual(funded.dinos.filter(dino=>dino.owned).map(dino=>dino.level),[2,2,2]);

 const short=settle({...save,journeyGrowthReserve:reserve+1});
 assert.equal(short.bones,baseline.bones);
 assert.deepEqual(short.dinos,baseline.dinos);
});

test('Auto Growth skips replays and runs with Auto Journey disabled',()=>{
 const {save,settle}=fixture();
 for(const change of [{stage:2},{autoAdvance:false}]){
  const state={...save,...change};
  const baseline=settle(state);
  const result=settle({...state,journeyGrowthReserve:1});
  assert.equal(result.bones,baseline.bones);
  assert.deepEqual(result.dinos,baseline.dinos);
 }
});


test('Auto Equip applies only to opted-in frontier victories with Auto Journey on',()=>{
 const save=newSave(now);
 const encounter=encounters[0];
 const battle={ended:true,victory:true,index:1,units:save.active.map(id=>({id}))};
 const upgrade={uid:'reward-upgrade',baseId:'flint-fangs',level:10,obtainedAt:now};
 const equips=state=>Object.values(awardCampaignVictory(state,encounter,battle,[upgrade],now).inventory.equipped)
  .some(slots=>slots.fang===upgrade.uid);
 assert.ok(equips({...save,journeyEquip:true}));
 assert.ok(!equips(save));
 assert.ok(!equips({...save,journeyEquip:true,stage:2}));
 assert.ok(!equips({...save,journeyEquip:true,autoAdvance:false}));
});

test('Auto Journey counts newly awarded gear at the storage threshold',()=>{
 const save={...newSave(now),autoMode:'continuous',storageStop:true};
 const cutoff=Math.ceil(inventoryCapacity(save)*0.9);
 save.inventory.items=Array(cutoff-1).fill({});
 const next=encounters[1];
 assert.equal(campaignAutoNext(1,next,0,save,now),next.global);
 assert.equal(campaignAutoNext(1,next,0,save,now,1),null);
 assert.equal(campaignAutoNext(1,next,0,{...save,storageStop:false},now,1),next.global);
});
