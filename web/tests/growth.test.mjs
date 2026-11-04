import {DUNGEONS,dungeonFloors} from "../src/dungeonCatalog.js";
import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,biomes,encounters} from "../src/game.js";
import {GROWTH_BOOSTS,growthPercent,growthBonuses,nextGrowthReward,isPrimeActive,effectiveGrowthStats,growthCost} from '../src/growth.js';
import {trainGrowth,awakenPrime,quoteGrowth,trainGrowthBulk} from '../src/growthActions.js';
import {combatPower,MUTATIONS} from '../src/endgame.js';
import {mutationEligibility} from '../src/mutationActions.js';
const start=1_000_000_000;
function stocked(){
 const s=newSave(start);return {...s,bones:2_000_000,essence:100};
}
test("new content extends original biomes to 10 tiers of 20 x 50 without changing first 250 stage identifiers",()=>{
 assert.equal(biomes.length,20);assert.equal(encounters.length,10000);
 assert.equal(new Set(biomes.map(x=>x.id)).size,20);
 assert.equal(new Set(encounters.map(x=>x.id)).size,10000);
 assert.equal(encounters[0].id,"verdant-expanse-01");
 assert.equal(encounters[49].id,"verdant-expanse-50");
 assert.equal(encounters[50].id,"ashen-badlands-01");
 assert.equal(encounters[249].id,"obsidian-crown-50");
 assert.equal(encounters[250].id,"crystalline-caverns-01");
 assert.equal(encounters[749].id,"eternal-prime-rift-50");
 assert.equal(encounters[999].id,"primordial-throne-50");
 for(let i=0;i<20;i++){
  const block=encounters.slice(i*50,(i+1)*50);
  assert.equal(block.length,50);
  assert.deepEqual(block.filter(x=>x.boss).map(x=>x.level),[10,20,30,40,50]);
  assert.equal(block[0].global,i*50+1);
 }
});
test("every Bones-funded training level adds exactly 1% growth and grants permanent milestones",()=>{
 let state=stocked(),d=state.dinos.find(x=>x.id==="rex");
 assert.equal(growthPercent(d),1);
 const nextCost=growthCost(d);assert.equal(nextCost,110);
 let total=0,milestones=[];
 for(let i=1;i<100;i++){
  const result=trainGrowth(state,"rex");
  assert.equal(result.ok,true);
  total+=result.cost;
  milestones.push(...result.unlocked.map(x=>x.at));
  state=result.save;d=state.dinos.find(x=>x.id==="rex");
  assert.equal(growthPercent(d),i+1);
 }
 assert.equal(growthPercent(d),100);
 assert.equal(state.bones,2_000_000-total);
 assert.deepEqual(milestones,GROWTH_BOOSTS.map(x=>x.at));
 assert.match(trainGrowth(state,"rex").reason,/Fully grown/);
});
test("25%, 50%, 75% offer distinct permanent passives, with smaller rewards between",()=>{
 const stages=[1,10,20,25,35,45,50,60,70,75,85,95,100];
 const found=stages.map(level=>growthBonuses({level}));
 for(let i=1;i<found.length;i++){
  assert.ok(found[i].attack>=found[i-1].attack);
  assert.ok(found[i].hp>=found[i-1].hp);
 }
 const at25=growthBonuses({level:25}),at50=growthBonuses({level:50}),at75=growthBonuses({level:75});
 assert.ok(at25.hp>growthBonuses({level:24}).hp);
 assert.ok(at50.attack>growthBonuses({level:49}).attack);
 assert.ok(at75.hp>growthBonuses({level:74}).hp);
 assert.ok(at75.attack>growthBonuses({level:74}).attack);
 assert.equal(nextGrowthReward({level:25}).at,35);
 assert.equal(nextGrowthReward({level:100}),null);
});
test("Prime cannot be purchased at 74%; it activates at 75% and costs 10 essence",()=>{
 let save=stocked();
 save={...save,dinos:save.dinos.map(d=>d.id==="rex"?{...d,level:74}:d)};
 assert.match(awakenPrime(save,"rex").reason,/75%/);
 save={...save,dinos:save.dinos.map(d=>d.id==="rex"?{...d,level:75}:d)};
 const awaken=awakenPrime(save,"rex");assert.equal(awaken.ok,true);
 assert.equal(awaken.save.essence,90);
 const rex=awaken.save.dinos.find(d=>d.id==="rex");
 assert.equal(isPrimeActive(rex),true);
 assert.equal(awakenPrime(awaken.save,"rex").ok,false);
});
test("legacy Prime is retained without early Prime bonuses until 75%",()=>{
 let legacy=stocked();
 legacy.dinos=legacy.dinos.map(d=>d.id==="rex"?{...d,level:3,prime:true,atk:d.atk+25,hp:d.hp+110}:d);
 const restored=restore(legacy),rex=restored.dinos.find(d=>d.id==="rex");
 assert.equal(rex.prime,true);
 assert.equal(isPrimeActive(rex),false);
 assert.equal(effectiveGrowthStats(rex).atk,rex.atk-25);
 assert.equal(effectiveGrowthStats(rex).hp,rex.hp-110);
 assert.match(awakenPrime(restored,"rex").reason,/75%/);
 const matured={...rex,level:75};
 assert.equal(isPrimeActive(matured),true);
 assert.equal(effectiveGrowthStats(matured).atk,rex.atk);
});
test("legacy saves preserve higher-stage progress and clamp historic growth to 100%",()=>{
 let s=stocked();s.stage=251;s.dinos=s.dinos.map(d=>d.id==="rex"?{...d,level:388,atk:d.atk+100,hp:d.hp+110}:d);
 let restored=restore(s);
 assert.equal(restored.stage,251);
 assert.equal(restored.dinos.find(d=>d.id==="rex").level,100);
 s.stage=751;restored=restore(s);
 assert.equal(restored.stage,751);
 assert.equal(restore({...s,stage:50000}).stage,10001);
});
test("growth passives actually increase party power in dungeons and auto-battle checks",()=>{
 const base=stocked();const trio=base.dinos.filter(d=>base.active.includes(d.id));
 const at24=combatPower(trio.map(d=>({...d,level:24})),base.idle,base.inventory);
 const at25=combatPower(trio.map(d=>({...d,level:25})),base.idle,base.inventory);
 const at50=combatPower(trio.map(d=>({...d,level:50})),base.idle,base.inventory);
 assert.ok(at25>at24);assert.ok(at50>at25);
});
test("Prime mutation is unavailable even to grandfathered Prime below 75%",()=>{
 const base=stocked(),dino={...base.dinos.find(d=>d.id==="rex"),level:20,prime:true};
 const spec={id:"rex",diet:"Carnivore"};
 const trait=MUTATIONS.find(m=>m.id==="prime-resonance");
 assert.match(mutationEligibility({...base,stage:180,shards:99,bones:99999},dino,spec,trait),/level 10|75%/);
 const later={...dino,level:75};
 assert.equal(mutationEligibility({...base,stage:180,shards:99,bones:99999},later,spec,trait),null);
});
test("the expanded campaign provides thirty repeatable dungeons across its tiers",()=>{
 assert.equal(DUNGEONS.length,30);
 assert.deepEqual(DUNGEONS.slice(3,6).map(x=>x.minStage),[260,420,620]);
 assert.equal(DUNGEONS.at(-1).minStage,10000);
});

test("bulk growth previews the exact intermediate costs for +1% and +10% across owned dinosaurs",()=>{
 let s=stocked();const ids=s.dinos.filter(d=>d.owned).map(d=>d.id);
 assert.equal(ids.length,3);
 const one=quoteGrowth(s,ids,1);
 assert.equal(one.ok,true);assert.equal(one.levels,3);assert.equal(one.cost,330);
 const ten=quoteGrowth(s,ids,10);
 assert.equal(ten.ok,true);assert.equal(ten.levels,30);
 // 110 * (1 + ... + 10) = 6,050 per dinosaur.
 assert.equal(ten.cost,18150);
 const done=trainGrowthBulk(s,ids,10);
 assert.equal(done.ok,true);assert.equal(done.save.bones,s.bones-ten.cost);
 assert.ok(ids.every(id=>growthPercent(done.save.dinos.find(d=>d.id===id))===11));
 assert.equal(done.save.dinos.find(d=>d.id==="carno").owned,false);
 assert.equal(done.save.dinos.find(d=>d.id==="carno").level,s.dinos.find(d=>d.id==="carno").level);
 const stepped=stocked();let result=stepped;for(let i=0;i<10;i++)result=trainGrowth(result,"rex").save;
 const bulk=trainGrowthBulk(stepped,["rex"],10);
 assert.deepEqual(bulk.save.dinos.find(d=>d.id==="rex"),result.dinos.find(d=>d.id==="rex"));
});
test("growth bulk never partially charges when short of Bones, and caps each creature at 100%",()=>{
 let s=stocked();s={...s,dinos:s.dinos.map(d=>d.id==="rex"?{...d,level:98}:d.id==="tri"?{...d,level:100}:d.id==="raptor"?{...d,level:97}:d)};
 const ids=["rex","tri","raptor"];
 const q=quoteGrowth(s,ids,10);
 assert.equal(q.levels,5);
 assert.equal(q.changes.length,2);
 assert.equal(q.cost,110*(98+99+97+98+99));
 const noMoney={...s,bones:q.cost-1};
 const fail=trainGrowthBulk(noMoney,ids,10);
 assert.equal(fail.ok,false);assert.deepEqual(noMoney.dinos,s.dinos);
 const trained=trainGrowthBulk({...s,bones:q.cost},ids,10);
 assert.equal(trained.ok,true);assert.equal(trained.save.bones,0);
 assert.ok(ids.every(id=>growthPercent(trained.save.dinos.find(d=>d.id===id))===100));
 assert.equal(quoteGrowth(trained.save,ids,1).ok,false);
 assert.equal(quoteGrowth(s,["carno"],1).ok,false);
 assert.equal(quoteGrowth(s,["rex"],3).ok,false);
});
test("bulk growth grants crossed bonuses and retains Prime eligibility rules",()=>{
 let s=stocked();s={...s,dinos:s.dinos.map(d=>d.id==="rex"?{...d,level:70}:d)};
 const result=trainGrowthBulk(s,["rex"],10);
 assert.equal(result.ok,true);
 assert.ok(result.unlocked.some(x=>x.at===75&&x.dinoId==="rex"));
 assert.equal(growthPercent(result.save.dinos.find(d=>d.id==="rex")),80);
 assert.equal(awakenPrime(result.save,"rex").ok,true);
});
