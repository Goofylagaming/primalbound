import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,biomes,encounters,EXPEDITION_TIERS,STAGES_PER_TIER,CAMPAIGN_STAGES,expeditionTier,expeditionAscension,campaignPosition,HIGH_TIER_GUARDIAN_TUNING} from "../src/game.js";
import {repeatStage} from "../src/progression.js";

test("all 10 tiers contain 20 biomes and 1000 levels apiece",()=>{
 assert.equal(EXPEDITION_TIERS.length,10);
 assert.equal(biomes.length,20);
 assert.equal(STAGES_PER_TIER,1000);
 assert.equal(CAMPAIGN_STAGES,10000);
 assert.equal(encounters.length,10000);
 assert.equal(new Set(encounters.map(e=>e.id)).size,10000);
 for(let i=0;i<10;i++){
  const tier=EXPEDITION_TIERS[i],stages=encounters.slice(i*1000,(i+1)*1000);
  assert.equal(tier.min,i*1000+1);
  assert.equal(tier.max,(i+1)*1000);
  assert.equal(stages.length,1000);
  assert.equal(stages[0].global,tier.min);
  assert.equal(stages.at(-1).global,tier.max);
  assert.equal(stages.every(e=>e.tier===i+1),true);
  assert.equal(stages.filter(e=>e.boss).length,100);
  assert.equal(stages.filter(e=>e.finalGuardian).length,20);
  assert.equal(new Set(stages.map(e=>e.biome)).size,20);
  assert.equal(stages[0].tierLevel,1);
  assert.equal(stages.at(-1).tierLevel,1000);
  assert.equal(expeditionTier(tier.min).id,tier.id);
  assert.equal(expeditionTier(tier.max).id,tier.id);
 }
 assert.equal(encounters.at(-1).enemy,"THE PRIMALBOUND EMPEROR");
});
test("tier cards use the same Bone rate multipliers as encounter rewards",()=>{
 for(const tier of EXPEDITION_TIERS){
  const expected=tier.id<=2?1:Math.pow(2.15,tier.id-2);
  assert.equal(tier.rewardMultiplier,expected,"tier "+tier.id+" multiplier");
  if(tier.id===1)continue;
  const opening=encounters[tier.min-1];
  assert.equal(opening.reward,Math.round(91100*expected),"tier "+tier.id+" opening Bones");
 }
});
test("original stage 1-1000 IDs and balances stay unchanged, including old 200-stage reward bands",()=>{
 const oldMultipliers=[1.2,1.6,2.2,3,4];
 for(let global=1;global<=1000;global++){
  const e=encounters[global-1],legacyBand=Math.floor((global-1)/200);
  assert.equal(e.global,global);
  assert.equal(e.id,biomes[Math.floor((global-1)/50)].id+"-"+String((global-1)%50+1).padStart(2,"0"));
  const originalPower=Math.round(36+global*4.9+Math.pow(global,1.17)*.6+(e.boss?global*1.9:0));
  assert.equal(e.power,Math.round(originalPower*(1+legacyBand*.08)));
  const originalBones=Math.round(85+global*22+(e.boss?global*19:0));
  assert.equal(e.reward,Math.round(originalBones*oldMultipliers[legacyBand]));
 }
 assert.equal(encounters[749].id,"eternal-prime-rift-50");
 assert.equal(encounters[999].id,"primordial-throne-50");
 assert.equal(encounters[1000].id,"verdant-expanse-tier-2-01");
 assert.equal(encounters[1999].id,"primordial-throne-tier-2-50");
 assert.equal(encounters[9999].id,"primordial-throne-tier-10-50");
});
test("global stage positions are exact across tier boundaries and legacy saves persist",()=>{
 for(const [n,tier,biome,level] of [[1,0,0,1],[50,0,0,50],[1000,0,19,50],[1001,1,0,1],[2050,2,0,50],[10000,9,19,50]]){
  const p=campaignPosition(n);
  assert.equal(p.global,n);
  assert.equal(p.tierIndex,tier);
  assert.equal(p.biome,biome);
  assert.equal(p.level,level);
  assert.equal(encounters[n-1].global,p.global);
 }
 const save={...newSave(1000),stage:1001,bones:31921,essence:112};
 assert.equal(restore(save).stage,1001);
 assert.equal(restore(save).bones,31921);
 assert.equal(restore({...save,stage:10001}).stage,10001);
 assert.equal(restore({...save,stage:100000}).stage,10001);
 assert.equal(campaignPosition(10001).global,10000);
});
test("later tiers are tougher and pay more while first-clear guardian bonuses remain single-use",()=>{
 for(let t=1;t<10;t++){
  const previous=encounters[(t-1)*1000+998]; // tier's late non-boss
  const next=encounters[t*1000]; // next tier start
  assert.ok(next.power>previous.power, "Power increases entering tier "+(t+1));
  assert.ok(next.reward>previous.reward,"Bones increase entering tier "+(t+1));
  assert.ok(next.essence>=previous.essence,"Prime Essence increases entering tier "+(t+1));
  assert.ok(expeditionAscension(t*1000+1)>expeditionAscension(t*1000));
 }
 for(const boss of encounters.filter(e=>e.boss)){
  assert.ok(boss.firstClear.bones>0);
  assert.ok(boss.firstClear.shards>0);
  assert.ok(boss.shards>0);
 }
 const e=encounters[1999],start={...newSave(1000),stage:2001,stamina:{value:100,updatedAt:1000}};
 const result=repeatStage(start,e,5,1000);
 assert.equal(result.ok,true);
 assert.equal(result.save.bones,start.bones+e.reward*5);
 assert.equal(result.save.essence,start.essence+e.essence*5);
 assert.equal(result.save.shards,start.shards);
});


test("tier 2-10 normal guardians have meaningful gate pressure and matching rewards",()=>{
 assert.deepEqual(HIGH_TIER_GUARDIAN_TUNING,{guardianPower:1.18,finalPower:1.28,guardianReward:1.12,finalReward:1.22,guardianEssence:1.10,finalEssence:1.15});
 for(let tier=2;tier<=10;tier++)for(let biome=0;biome<20;biome++){
  const base=(tier-1)*1000+biome*50;
  for(const level of [10,30]){const gate=encounters[base+level-1],previous=encounters[base+level-2];assert.equal(gate.boss,true);assert.equal(gate.mutation,undefined);assert.ok(gate.power>=previous.power*1.15,"tier "+tier+" biome "+biome+" guardian "+level);assert.ok(gate.reward>=previous.reward*1.1);}
  const final=encounters[base+49],previous=encounters[base+48];if(!final.mutation){assert.ok(final.power>=previous.power*1.25,"tier "+tier+" biome "+biome+" final");assert.ok(final.reward>=previous.reward*1.2);}
 }
});
