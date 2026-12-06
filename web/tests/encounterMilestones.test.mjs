import test from "node:test";
import assert from "node:assert/strict";
import {encounters,EXPEDITION_TIERS,biomes,newSave,restore} from "../src/game.js";
import {encounterMilestone,nextExpeditionMilestone,EXPEDITION_MILESTONES,REGULAR_ENCOUNTER} from "../src/encounterMilestones.js";

test("W21.1 resolves overlapping milestones from highest priority at each tier boundary",()=>{
 const expected=[
  [1,"regular"],[9,"regular"],[10,"elite"],[49,"regular"],
  [50,"mini-boss"],[99,"regular"],[100,"major-boss"],
  [250,"mini-boss"],[500,"biome-guardian"],[999,"regular"],[1000,"tier-apex"]
 ];
 for(const [level,id] of expected)assert.equal(encounterMilestone(level)?.id,id,"tier stage "+level);
 for(const invalid of [0,-10,1001,1.5,NaN,Infinity,"10",null,undefined])
  assert.equal(encounterMilestone(invalid),null);
 assert.equal(REGULAR_ENCOUNTER.label,"Wilderness Encounter");
 assert.deepEqual(EXPEDITION_MILESTONES.map(x=>x.every),[1000,500,100,50,10]);
});

test("each of the ten expeditions has 80 elite, 10 mini, 8 major, one biome guardian and one apex",()=>{
 assert.equal(encounters.length,10000);
 const expected={"regular":900,"elite":80,"mini-boss":10,"major-boss":8,"biome-guardian":1,"tier-apex":1};
 for(const tier of EXPEDITION_TIERS){
  const counts={};
  for(let level=1;level<=1000;level++){
   const encounter=encounters[tier.min+level-2];
   const milestone=encounterMilestone(level);
   assert.equal(encounter.tierLevel,level);
   assert.equal(encounter.global,tier.min+level-1);
   assert.equal(encounter.milestone,milestone);
   assert.equal(encounter.boss,milestone.id!=="regular");
   assert.equal(encounter.finalGuardian,level%50===0);
   counts[milestone.id]=(counts[milestone.id]||0)+1;
  }
  assert.deepEqual(counts,expected,"tier "+tier.id);
 }
 assert.equal(encounters[999].milestone.id,"tier-apex");
 assert.equal(encounters[1000].milestone.id,"regular");
 assert.equal(encounters[1499].milestone.id,"biome-guardian");
 assert.equal(encounters[1999].milestone.id,"tier-apex");
 assert.equal(encounters[9999].enemy,"THE PRIMALBOUND EMPEROR");
});

test("milestone previews advance without skipping tier-relative encounter boundaries",()=>{
 for(const [from,next,kind] of [[1,10,"elite"],[10,10,"elite"],[49,50,"mini-boss"],
  [51,60,"elite"],[99,100,"major-boss"],[499,500,"biome-guardian"],
  [501,510,"elite"],[999,1000,"tier-apex"],[1000,1000,"tier-apex"]]){
  const m=nextExpeditionMilestone(from);
  assert.equal(m?.tierLevel,next);
  assert.equal(m?.milestone.id,kind);
 }
 assert.equal(nextExpeditionMilestone(1001),null);
 assert.equal(nextExpeditionMilestone(0),null);
});

test("rank metadata leaves legacy save fields, IDs, rewards and first-clear bonuses intact",()=>{
 const original=restore({...newSave(1000),stage:1001,bones:812345,essence:2345,shards:142,
  claimed:["expedition-tier-1-cache"],wins:999},1000);
 assert.equal(original.stage,1001);
 assert.equal(original.bones,812345);
 assert.equal(original.essence,2345);
 assert.equal(original.shards,142);
 assert.deepEqual(original.claimed,["expedition-tier-1-cache"]);
 assert.equal(original.wins,999);
 for(const global of [10,50,100,500,1000,1001,1500,2000,10000]){
  const e=encounters[global-1],expectedBiome=Math.floor(((global-1)%1000)/50);
  const expectedLevel=(global-1)%50+1;
  const tier=Math.floor((global-1)/1000)+1;
  const expectedId=biomes[expectedBiome].id+(tier===1?"":"-tier-"+tier)+"-"+String(expectedLevel).padStart(2,"0");
  assert.equal(e.id,expectedId);
  assert.equal(e.biome,expectedBiome);
  assert.equal(e.level,expectedLevel);
  assert.ok(e.power>0&&e.reward>0&&e.firstClear);
  assert.equal(Object.prototype.hasOwnProperty.call(original,"milestone"),false);
 }
});
