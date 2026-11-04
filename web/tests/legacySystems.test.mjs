import test from "node:test";
import assert from "node:assert/strict";
import {species,biomes,encounters,newSave,restore} from "../src/game.js";
import {growthPercent} from "../src/growth.js";
import {combatPower} from "../src/endgame.js";
import {TALENT_BRANCHES,MASTERY_TIERS,normalizeTalents,earnedTalentPoints,spentTalentPoints,availableTalentPoints,talentBonuses,talentRegen,assignTalent,normalizeMastery,recordMastery,claimMastery,normalizeTitans,titanThreat,titanPowerBonus,titanStaminaCost} from '../src/legacySystems.js';
import {challengeTitan} from '../src/titanActions.js';

const now=1_700_000_000_000;
const stocked=()=>({...newSave(now),bones:100000,essence:200,shards:100,stage:1001});
test("growth creates ten spendable points at 100%, none below ten",()=>{
 assert.equal(earnedTalentPoints({level:1}),0);
 assert.equal(earnedTalentPoints({level:9}),0);
 assert.equal(earnedTalentPoints({level:10}),1);
 assert.equal(earnedTalentPoints({level:75}),7);
 assert.equal(earnedTalentPoints({level:100}),10);
});
test("talent branches capped at five ranks; cannot spend points not earned",()=>{
 let save=stocked();
 assert.equal(assignTalent(save,"rex","ferocity").ok,false);
 save={...save,dinos:save.dinos.map(d=>d.id==="rex"?{...d,level:100}:d)};
 for(let i=0;i<5;i++){
  const next=assignTalent(save,"rex","ferocity");
  assert.equal(next.ok,true);
  save=next.save;
 }
 assert.equal(assignTalent(save,"rex","ferocity").ok,false);
 for(let i=0;i<5;i++)save=assignTalent(save,"rex","fortitude").save;
 assert.equal(availableTalentPoints(save.dinos.find(d=>d.id==="rex")),0);
 assert.equal(assignTalent(save,"rex","instinct").ok,false);
 assert.equal(spentTalentPoints(save.dinos.find(d=>d.id==="rex")),10);
});
test("talent bonus affects real pack power and instinct regeneration applies every fourth round",()=>{
 let save=stocked();
 save={...save,dinos:save.dinos.map(d=>d.id==="rex"?{...d,level:70}:d)};
 const before=combatPower(save.dinos.filter(d=>save.active.includes(d.id)),save.idle,save.inventory,save.titans);
 save=assignTalent(save,"rex","ferocity").save;
 const after=combatPower(save.dinos.filter(d=>save.active.includes(d.id)),save.idle,save.inventory,save.titans);
 assert.ok(after>before);
 save=assignTalent(save,"rex","instinct").save;
 const rex=save.dinos.find(d=>d.id==="rex");
 assert.equal(Math.round(talentBonuses(rex).attack*100),109);
 assert.equal(talentRegen(rex,2),0);
 assert.equal(talentRegen(rex,3),5);
});
test("normalization rejects invalid ranks and masteries from imported saves",()=>{
 assert.deepEqual(normalizeTalents({ferocity:99,fortitude:-5,instinct:"2"}),{ferocity:5,fortitude:0,instinct:2});
 const mastery=normalizeMastery({"verdant-expanse":{wins:24,claimed:[10,10,999]}},biomes.map(b=>b.id));
 assert.equal(mastery["verdant-expanse"].wins,24);
 assert.deepEqual(mastery["verdant-expanse"].claimed,[5]);
 assert.equal(Object.keys(mastery).length,20);
});
test("old mastery claims map onto the new lower thresholds without duplicate payouts",()=>{
 const migrated=normalizeMastery({"verdant-expanse":{wins:250,claimed:[10,25,50,100,250]}},biomes.map(b=>b.id));
 assert.deepEqual(migrated["verdant-expanse"].claimed,[5,15,30,60,100]);
 assert.equal(migrated["verdant-expanse"].version,2);
 const current=normalizeMastery({"verdant-expanse":{version:2,wins:100,claimed:[100]}},biomes.map(b=>b.id));
 assert.deepEqual(current["verdant-expanse"].claimed,[100]);
});
test("first-clear and repeat-run victories count toward the same mastery ledger",()=>{
 let save=stocked(),id=biomes[0].id;
 save=recordMastery(save,id,1);
 save=recordMastery(save,id,5);
 save=recordMastery(save,id,10);
 assert.equal(save.mastery[id].wins,16);
 const result=claimMastery(save,id,5);
 assert.equal(result.ok,true);
 assert.equal(result.save.bones,save.bones+MASTERY_TIERS[0].bones);
 assert.equal(result.save.essence,save.essence+MASTERY_TIERS[0].essence);
 assert.equal(result.save.shards,save.shards+MASTERY_TIERS[0].shards);
 assert.equal(claimMastery(result.save,id,5).ok,false);
 assert.equal(claimMastery(result.save,id,15).ok,true);
});
test("mastery cannot be credited to an unknown biome or with abusive run quantity",()=>{
 const save=stocked();
 assert.equal(recordMastery(save,"invalid-id",10),save);
 assert.equal(recordMastery(save,biomes[0].id,1000),save);
});
test("Titan hunts are locked until each biome is fully completed",()=>{
 const save={...stocked(),stage:50};
 assert.equal(challengeTitan(save,0,1e8,biomes,encounters,now).ok,false);
 const unlocked={...save,stage:51};
 assert.equal(challengeTitan(unlocked,0,1e8,biomes,encounters,now).ok,true);
});
test("Titan battle uses three increasing power phases and requires enough stamina",()=>{
 const threat=titanThreat(0,encounters);
 const s={...stocked(),stamina:{value:10,updatedAt:now}};
 assert.equal(challengeTitan(s,0,threat*4,biomes,encounters,now).ok,false);
 const adequate={...s,stamina:{value:100,updatedAt:now}};
 const r=challengeTitan(adequate,0,threat*.76,biomes,encounters,now);
 assert.equal(r.ok,true);
 assert.equal(r.victory,false);
 assert.equal(r.cleared,1);
 assert.equal(r.reward.shards,0);
 assert.equal(titanStaminaCost(0),12);
 assert.equal(titanStaminaCost(18),24);
 assert.equal(r.save.stamina.value,88);
});
test("first Titan kill rewards shards, unique permanent aura, and resets next AEST day",()=>{
 const save=stocked(),id=biomes[0].id;
 const first=challengeTitan(save,0,1e9,biomes,encounters,now);
 assert.equal(first.ok,true);assert.equal(first.victory,true);assert.equal(first.firstClear,true);
 assert.equal(first.cleared,3);
 assert.equal(first.save.titans.clears[id],1);
 assert.equal(first.save.stamina.value,88);
 assert.ok(first.reward.shards>0);
 assert.equal(titanPowerBonus(first.save.titans),1.01);
 assert.equal(challengeTitan(first.save,0,1e9,biomes,encounters,now).ok,false);
 const nextDay=challengeTitan(first.save,0,1e9,biomes,encounters,now+24*3600*1000);
 assert.equal(nextDay.ok,true);
 assert.equal(nextDay.victory,true);
 assert.equal(nextDay.firstClear,false);
 assert.ok(nextDay.reward.shards<first.reward.shards);
 assert.equal(titanPowerBonus(nextDay.save.titans),1.01);
});
test("Titan lockout rolls over at midnight AEST",()=>{
 const before=Date.UTC(2026,9,24,13,59),after=Date.UTC(2026,9,24,14,1),id=biomes[0].id;
 const save={...stocked(),stage:1001,stamina:{value:100,updatedAt:before}};
 const first=challengeTitan(save,0,1e9,biomes,encounters,before);assert.equal(first.ok,true);assert.equal(first.victory,true);
 assert.equal(first.save.titans.lastWinDay[id],"2026-10-24");
 const second=challengeTitan(first.save,0,1e9,biomes,encounters,after);assert.equal(second.ok,true);
});
test("later Titans unlock additional permanent aura but not beyond 15%",()=>{
 let save=stocked();
 for(let i=0;i<biomes.length;i++){
  const r=challengeTitan(save,i,1e9,biomes,encounters,now+i*24*3600*1000);
  assert.equal(r.ok,true,biomes[i].name+" should be available");
  save=r.save;
 }
 assert.equal(Object.values(save.titans.clears).filter(x=>x>0).length,20);
 assert.equal(Math.round(titanPowerBonus(save.titans)*100),115);
});
test("legacy saves get safe default talents and new challenge data without losing existing growth",()=>{
 const old=newSave(now);
 delete old.mastery;delete old.titans;
 old.stage=300;old.dinos=old.dinos.map(d=>d.id==="rex"?{...d,level:75,prime:true,talents:undefined}:d);
 const migrated=restore(old);
 assert.equal(migrated.stage,300);
 assert.equal(migrated.dinos.find(d=>d.id==="rex").level,75);
 assert.equal(migrated.dinos.find(d=>d.id==="rex").prime,true);
 assert.equal(migrated.dinos.find(d=>d.id==="rex").talents.ferocity,0);
 assert.equal(Object.keys(migrated.mastery).length,20);
 assert.equal(Object.keys(migrated.titans.clears).length,20);
});
