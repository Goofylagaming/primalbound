import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,biomes,encounters,EXPEDITION_TIERS,expeditionTier} from "../src/game.js";
import {repeatStage} from "../src/progression.js";
test("five expedition tiers each contain four biomes and 200 stages",()=>{
 assert.equal(EXPEDITION_TIERS.length,5);
 assert.equal(biomes.length,20);
 assert.equal(encounters.length,1000);
 assert.equal(new Set(encounters.map(e=>e.id)).size,1000);
 for(let t=0;t<5;t++){
  const tier=EXPEDITION_TIERS[t],stages=encounters.filter(e=>e.tier===tier.id);
  assert.equal(stages.length,200);
  assert.equal(stages[0].global,tier.min);
  assert.equal(stages.at(-1).global,tier.max);
  assert.equal(stages.filter(e=>e.boss).length,20);
  assert.equal(stages.filter(e=>e.finalGuardian).length,4);
  assert.equal(expeditionTier(tier.min).id,tier.id);
 }
 assert.equal(encounters.at(-1).enemy,"THE PRIMALBOUND EMPEROR");
});
test("all old 750 stages keep their exact IDs and expanded saves preserve original progress",()=>{
 assert.equal(encounters[0].id,"verdant-expanse-01");
 assert.equal(encounters[249].id,"obsidian-crown-50");
 assert.equal(encounters[749].id,"eternal-prime-rift-50");
 assert.equal(encounters[750].id,"amber-temple-01");
 const original={...newSave(1000),stage:751,bones:31921,essence:112};
 assert.equal(restore(original).stage,751);
 assert.equal(restore(original).bones,31921);
 assert.equal(restore({...original,stage:1001}).stage,1001);
 assert.equal(restore({...original,stage:333333}).stage,1001);
});
test("bonuses scale by tier and all guardian first-clear rewards are positive",()=>{
 const first=encounters[9],last=encounters.at(-1);
 assert.ok(last.reward>first.reward);
 assert.ok(last.essence>first.essence);
 assert.ok(last.shards>first.shards);
 assert.ok(last.firstClear.bones>first.firstClear.bones);
 assert.ok(last.firstClear.shards>first.firstClear.shards);
 for(const e of encounters.filter(x=>x.boss)){
  assert.ok(e.firstClear.bones>0);
  assert.ok(e.firstClear.essence>=e.tier);
  assert.ok(e.firstClear.shards>0);
 }
 assert.equal(encounters[0].firstClear.bones,0);
 assert.equal(encounters[0].shards,0);
});
test("repeat run pays only listed regular rewards and cannot re-claim first-clear guardian bonus",()=>{
 const e=encounters[799],start={...newSave(1000),stage:801,stamina:{value:100,updatedAt:1000}};
 const result=repeatStage(start,e,5,1000);
 assert.equal(result.ok,true);
 assert.equal(result.save.bones,start.bones+e.reward*5);
 assert.equal(result.save.essence,start.essence+e.essence*5);
 assert.equal(result.save.shards,start.shards);
});
