import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,species} from "../src/game.js";
import {MUTATIONS,mutationBonus,mutationEligibility,acquireMutation,dungeonFloors,DUNGEONS,enterDungeon,combatPower} from "../src/endgame.js";
const now=1_000_000_000;
function advanced(){
 const s=newSave(now);return {...s,stage:120,bones:50000,shards:120,dinos:s.dinos.map(d=>({...d,level:15,atk:d.atk+100,hp:d.hp+180}))};
}
test("legacy saves migrate without wiping roster and progress",()=>{
 const old=newSave(now);
 delete old.shards;delete old.dungeons;old.stage=37;old.bones=7021;
 old.dinos=old.dinos.map(d=>{const {...withoutMutations}=d;delete withoutMutations.mutations;return withoutMutations;});
 const restored=restore(old);
 assert.equal(restored.stage,37);
 assert.equal(restored.bones,7021);
 assert.equal(restored.shards,0);
 assert.equal(restored.dungeons.runs,0);
 assert.equal(restored.dinos.find(d=>d.id==="rex").owned,true);
 assert.deepEqual(restored.dinos.find(d=>d.id==="rex").mutations,[]);
});
test("carnivore mutations cannot be applied to a herbivore",()=>{
 const s=advanced(),tri=s.dinos.find(d=>d.id==="tri"),t=species.find(x=>x.id==="tri");
 assert.match(mutationEligibility(s,tri,t,MUTATIONS.find(m=>m.id==="predator-instinct")),/incompatible/);
 assert.equal(acquireMutation(s,"tri","predator-instinct",species).ok,false);
});
test("mutations cost shards and Bones and may not be equipped twice",()=>{
 const s=advanced(); const m=MUTATIONS.find(x=>x.id==="predator-instinct");
 const r=acquireMutation(s,"rex",m.id,species);
 assert.equal(r.ok,true);
 assert.equal(r.save.bones,s.bones-m.bones);
 assert.equal(r.save.shards,s.shards-m.shards);
 assert.deepEqual(r.save.dinos.find(d=>d.id==="rex").mutations,["predator-instinct"]);
 assert.equal(acquireMutation(r.save,"rex",m.id,species).ok,false);
 assert.equal(s.dinos.find(d=>d.id==="rex").mutations.length,0,"original input not mutated");
});
test("mutation slots capped at 3; Prime trait requires Prime",()=>{
 let s=advanced();
 for(const id of ["predator-instinct","serrated-bite","iron-hide"]){
   const r=acquireMutation(s,"rex",id,species);
   assert.equal(r.ok,true,id);
   s=r.save;
 }
 assert.equal(acquireMutation(s,"rex","prime-resonance",species).ok,false);
 let other=advanced();assert.match(mutationEligibility(other,other.dinos.find(d=>d.id==="rex"),species.find(d=>d.id==="rex"),MUTATIONS.find(m=>m.id==="prime-resonance")),/Prime/);
 other={...other,dinos:other.dinos.map(d=>d.id==="rex"?{...d,level:75,prime:true}:d)};
 assert.equal(acquireMutation(other,"rex","prime-resonance",species).ok,true);
});
test("mutation percentage bonuses translate into actual party combat power",()=>{
 let s=advanced();const team=s.dinos.filter(d=>s.active.includes(d.id));
 const before=combatPower(team,s.idle);
 s=acquireMutation(s,"rex","predator-instinct",species).save;
 const after=combatPower(s.dinos.filter(d=>s.active.includes(d.id)),s.idle);
 assert.ok(after>before);
 assert.equal(Math.round(mutationBonus(s.dinos.find(d=>d.id==="rex")).attack*100),113);
});
test("dungeon stamina costs are reduced and stay at or below 25",()=>{
 assert.deepEqual(DUNGEONS.slice(0,6).map(d=>d.stamina),[5,8,10,12,15,18]);
 assert.equal(Math.max(...DUNGEONS.map(d=>d.stamina)),25);
 assert.ok(DUNGEONS.every(d=>d.stamina>=5&&d.stamina<=25));
 assert.ok(DUNGEONS.slice(6).every((d,i,all)=>i===0||d.stamina>=all[i-1].stamina));
});
test("the dungeon catalog expands to thirty unique, campaign-gated routes",()=>{
 assert.equal(DUNGEONS.length,30);
 assert.equal(new Set(DUNGEONS.map(d=>d.id)).size,30);
 assert.deepEqual(DUNGEONS.slice(6).map(d=>d.minStage),[800,1200,1600,2000,2400,2800,3200,3600,4000,4400,4800,5200,5600,6000,6400,6800,7200,7600,8000,8400,8800,9200,9600,10000]);
 assert.ok(DUNGEONS.every(d=>Number.isFinite(d.baseThreat)&&d.baseThreat>0&&d.bones>0&&d.essence>0&&d.shards>0));
});
test("every dungeon defines five increasing floors",()=>{
 assert.equal(DUNGEONS.length,30);
 for(const dungeon of DUNGEONS){
  const floors=dungeonFloors(dungeon);
  assert.equal(floors.length,5);
  assert.ok(floors.every((f,i)=>f.floor===i+1&&(i===0||f.threat>floors[i-1].threat)));
 }
});
test("locked dungeon cannot be entered even with stamina",()=>{
 const s=newSave(now);const d=DUNGEONS[0];
 assert.equal(enterDungeon(s,d.id,9999,now).ok,false);
});
test("dungeon consumes stamina; clears award first-time shards once",()=>{
 const s=advanced(),id=DUNGEONS[0].id;
 let r=enterDungeon(s,id,9999,now);
 assert.equal(r.ok,true);assert.equal(r.victory,true);assert.equal(r.floorsCleared,5);
 assert.equal(r.save.stamina.value,95);
 assert.equal(r.reward.shards,DUNGEONS[0].shards+DUNGEONS[0].firstClearShards);
 assert.equal(r.save.dungeons.clears[id],1);
 const next=enterDungeon(r.save,id,9999,now);
 assert.equal(next.ok,true);assert.equal(next.save.stamina.value,90);
 assert.equal(next.reward.shards,DUNGEONS[0].shards);
 assert.equal(next.save.dungeons.clears[id],2);
});
test("expanded dungeon progress persists and the final route can be entered at its stage gate",()=>{
 const final=DUNGEONS.at(-1),save={...advanced(),stage:10001,dungeons:{runs:4,clears:{[final.id]:2,unknown:8},best:{[final.id]:4,unknown:5}}};
 const restored=restore(save,now);
 assert.equal(restored.dungeons.clears[final.id],2);
 assert.equal(restored.dungeons.best[final.id],4);
 assert.equal(restored.dungeons.clears.unknown,undefined);
 const result=enterDungeon(restored,final.id,1e12,now);
 assert.equal(result.ok,true);
 assert.equal(result.victory,true);
 assert.equal(result.save.stamina.value,75);
 assert.equal(result.save.dungeons.clears[final.id],3);
});
test("failing a dungeon still consumes stamina, never grants mutation shards",()=>{
 const s=advanced();
 const result=enterDungeon(s,DUNGEONS[0].id,100,now);
 assert.equal(result.ok,true);assert.equal(result.victory,false);
 assert.equal(result.reward.shards,0);assert.equal(result.reward.essence,0);
 assert.equal(result.save.stamina.value,95);
 assert.equal(result.save.dungeons.clears[DUNGEONS[0].id]||0,0);
});
test("insufficient dungeon stamina returns no rewards",()=>{
 const s={...advanced(),stamina:{value:1,updatedAt:now}};
 const result=enterDungeon(s,DUNGEONS[1].id,9999,now);
 assert.equal(result.ok,false);assert.equal(s.stamina.value,1);
});
