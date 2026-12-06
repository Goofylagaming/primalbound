import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,EXPEDITION_TIERS} from "../src/game.js";
import {expeditionCacheForTier,expeditionCacheProgress,claimReadyExpeditionCaches,claimExpeditionCache} from "../src/expeditionRewards.js";

test("every full expedition tier has a larger completion cache",()=>{
 let previous=null;
 for(const tier of EXPEDITION_TIERS){
  const reward=expeditionCacheForTier(tier.id);
  assert.equal(reward.max,tier.id*1000);
  assert.equal(reward.tierId,tier.id);
  assert.ok(reward.bones>0&&reward.essence>0&&reward.shards>0);
  if(previous){
   assert.ok(reward.bones>previous.bones);
   assert.ok(reward.essence>previous.essence);
   assert.ok(reward.shards>previous.shards);
  }
  previous=reward;
 }
 assert.equal(expeditionCacheForTier(11),null);
 assert.equal(expeditionCacheForTier(0),null);
});

test("tier cache preview lists every existing reward and reports save progress without mutation",()=>{
 const save=restore({...newSave(1000),stage:1001});
 const preview=expeditionCacheProgress(save);
 assert.equal(preview.length,EXPEDITION_TIERS.length);
 assert.deepEqual(preview.map(row=>row.tierId),EXPEDITION_TIERS.map(tier=>tier.id));
 for(const row of preview){
  const reward=expeditionCacheForTier(row.tierId);
  assert.deepEqual({bones:row.bones,essence:row.essence,shards:row.shards},{bones:reward.bones,essence:reward.essence,shards:reward.shards});
  assert.equal(row.status,row.tierId===1?"ready":"locked");
 }
 const claimed=claimExpeditionCache(save,1);
 assert.equal(expeditionCacheProgress(claimed.save)[0].status,"claimed");
 assert.equal(save.stage,1001);
 assert.deepEqual(save.claimed,[]);
});

test("ready tier caches can be collected together once without partial or duplicate claims",()=>{
 const save=restore({...newSave(1000),stage:2051,bones:90,essence:4,shards:3,claimed:["older-reward"]});
 const result=claimReadyExpeditionCaches(save);
 const first=expeditionCacheForTier(1),second=expeditionCacheForTier(2);
 assert.equal(result.ok,true);
 assert.deepEqual(result.rewards.map(cache=>cache.tierId),[1,2]);
 assert.equal(result.save.bones,90+first.bones+second.bones);
 assert.equal(result.save.essence,4+first.essence+second.essence);
 assert.equal(result.save.shards,3+first.shards+second.shards);
 assert.deepEqual(result.save.claimed,["older-reward",first.key,second.key]);
 assert.deepEqual(save.claimed,["older-reward"]);
 assert.equal(claimReadyExpeditionCaches(result.save).ok,false);
});

test("cache cannot be claimed until its guardian is defeated",()=>{
 const initial=newSave(1000);
 assert.equal(claimExpeditionCache(initial,1).ok,false);
 assert.equal(claimExpeditionCache({...initial,stage:1000},1).ok,false);
 assert.equal(claimExpeditionCache({...initial,stage:1001},2).ok,false);
 assert.equal(claimExpeditionCache({...initial,stage:1001},999).ok,false);
});

test("previously completed tiers can claim once without altering unrelated save progress",()=>{
 const initial=restore({...newSave(1000),stage:2050,bones:120,essence:3,shards:2,claimed:["original-claim"]});
 const first=claimExpeditionCache(initial,1);
 assert.equal(first.ok,true);
 assert.equal(initial.bones,120);
 assert.equal(first.save.bones,120+first.reward.bones);
 assert.equal(first.save.essence,3+first.reward.essence);
 assert.equal(first.save.shards,2+first.reward.shards);
 assert.equal(first.save.stage,2050);
 assert.ok(first.save.claimed.includes("original-claim"));
 assert.equal(claimExpeditionCache(first.save,1).ok,false);
 const second=claimExpeditionCache(first.save,2);
 assert.equal(second.ok,true);
 assert.equal(second.save.claimed.length,3);
 assert.equal(claimExpeditionCache(second.save,3).ok,false);
 const afterReload=restore(second.save);
 assert.equal(claimExpeditionCache(afterReload,1).ok,false);
 assert.equal(claimExpeditionCache(afterReload,2).ok,false);
});

test("final tier 10 cache remains available at terminal stage 10001",()=>{
 const finished=restore({...newSave(1000),stage:10001});
 const bonus=claimExpeditionCache(finished,10);
 assert.equal(bonus.ok,true);
 assert.equal(bonus.save.stage,10001);
 assert.equal(restore(bonus.save).claimed.includes(bonus.reward.key),true);
});
