import test from "node:test";
import assert from "node:assert/strict";
import {staminaFresh,settleStamina,staminaNextIn,repeatStage,canAutoAdvance,autoJourneyNext,creditDaily,claimDaily,claimAllDaily,todayKey,clearedCampaignStage,hasClearedCampaignStage,SWEEP_COUNTS} from "../src/progression.js";
import {newSave,restore,encounters,species} from "../src/game.js";
const minute=60*1000;

test("campaign clear gates use completed stages, not the next playable stage",()=>{
 assert.equal(clearedCampaignStage(1),0);assert.equal(clearedCampaignStage(10),9);assert.equal(clearedCampaignStage(1001),1000);
 assert.equal(hasClearedCampaignStage(10,9),true);assert.equal(hasClearedCampaignStage(10,10),false);
 assert.equal(hasClearedCampaignStage(1000,1000),false);assert.equal(hasClearedCampaignStage(1001,1000),true);
 for(const frontier of [0,-1,NaN,Infinity,1.5])assert.equal(clearedCampaignStage(frontier),0);
 for(const stage of [0,-1,NaN,Infinity,1.5])assert.equal(hasClearedCampaignStage(1001,stage),false);
});

test("all 10000 stages remain present and unique",()=>{
 assert.equal(encounters.length,10000);
 assert.equal(new Set(encounters.map(x=>x.id)).size,10000);
 assert.ok(species.length>49); // Existing 49 plus ARK-era recruits
 for(let biome=0;biome<20;biome++){
  const levels=encounters.filter(x=>x.tier===1&&x.biome===biome);
  assert.equal(levels.length,50);
  assert.equal(levels.filter(x=>x.boss).length,5);
 }
});
test("AEST day changes at 00:00 UTC+10, not at UTC midnight",()=>{
 const before=Date.UTC(2026,9,24,13,59,59),after=Date.UTC(2026,9,24,14,0,0);
 assert.equal(todayKey(before),"2026-10-24");
 assert.equal(todayKey(after),"2026-10-25");
});
test("fresh saves start with full stamina, auto-advance and daily missions",()=>{
 const s=newSave(100000000);assert.equal(s.stamina.value,100);
 assert.equal(s.autoAdvance,true);
 assert.equal(s.daily.battleWins,0);
});
test("stamina regenerates 1 every 2 minutes up to 100",()=>{
 const start={value:60,updatedAt:100000000};
 assert.equal(settleStamina(start,100000000+2*minute).value,61);
 assert.equal(settleStamina(start,100000000+80*minute).value,100);
 assert.equal(staminaNextIn(start,100000000+minute),minute);
});
test("stamina spending preserves partial regeneration",()=>{
 let s=settleStamina({value:10,updatedAt:100000000},100000000+3*minute);
 assert.equal(s.value,11);
 assert.equal(s.updatedAt,100000000+2*minute);
 assert.equal(settleStamina(s,100000000+4*minute).value,12);
});
test("no sweeps on uncleared stages, valid sweep pays exactly once",()=>{
 const s=newSave(100000000),first=encounters[0];
 assert.equal(repeatStage(s,first,5,100000000).ok,false);
 assert.deepEqual(SWEEP_COUNTS,[2,5,10]);
 const unlocked={...s,stage:2};
 const quick=repeatStage(unlocked,first,2,100000000);
 assert.equal(quick.ok,true);
 assert.equal(quick.reward.bones,first.reward*2);
 assert.equal(quick.reward.essence,first.essence*2);
 assert.equal(quick.save.wins,s.wins+2);
 assert.equal(quick.save.stamina.value,98);
 const result=repeatStage(unlocked,first,5,100000000);
 assert.equal(result.ok,true);
 assert.equal(result.save.bones,s.bones+first.reward*5);
 assert.equal(result.save.essence,s.essence+first.essence*5);
 assert.equal(result.save.wins,s.wins+5);
 assert.equal(result.save.stamina.value,95);
 assert.equal(repeatStage(result.save,first,10,100000000).save.stamina.value,85);
});
test("sweeps reject insufficient stamina and disallowed run counts",()=>{
 const s={...newSave(100000000),stage:2,stamina:{value:1,updatedAt:100000000}};
 assert.equal(repeatStage(s,encounters[0],2,100000000).ok,false);
 assert.equal(repeatStage(s,encounters[0],5,100000000).ok,false);
 assert.equal(repeatStage(s,encounters[0],1,100000000).ok,false);
 assert.equal(repeatStage({...s,stamina:{value:10,updatedAt:100000000}},encounters[0],3,100000000).ok,false);
});
test("auto-advance requires a win, next level and strictly greater power",()=>{
 const next=encounters[1];
 assert.equal(canAutoAdvance(1,next,next.power+1,true),true);
 assert.equal(canAutoAdvance(1,next,next.power,true),false);
 assert.equal(canAutoAdvance(1,next,next.power+1,false),false);
 assert.equal(canAutoAdvance(2,next,next.power+1,true),false);
 assert.equal(canAutoAdvance(250,undefined,1e9,true),false);
});
test("old save migrates with full stamina and remembers disabling auto-advance",()=>{
 const original=newSave(100000000);
 const legacy={...original,stamina:undefined,daily:undefined,autoAdvance:undefined};
 const restored=restore(legacy);
 assert.equal(restored.stamina.value,100);
 const chosen=restore({...original,stamina:{value:0,updatedAt:Date.now()},autoAdvance:false});
 assert.equal(chosen.stamina.value,0);
 assert.equal(chosen.autoAdvance,false);
});
test("daily missions credit wins and sweeps, never double-pay",()=>{
 const now=Date.UTC(2026,9,20,1,0,0);
 let save=newSave(now);
 save={...save,daily:creditDaily(save.daily,{wins:5,sweeps:5},now)};
 const outcome=claimDaily(save,"sweep",now);
 assert.equal(outcome.ok,true);
 assert.equal(outcome.save.bones,save.bones+400);
 assert.equal(claimDaily(outcome.save,"sweep",now).ok,false);
 assert.equal(claimDaily(outcome.save,"apex",now).ok,false);
});
test("claiming all ready daily missions is atomic and pays each reward once",()=>{
 const now=Date.UTC(2026,9,20,1,0,0);
 const original=newSave(now),save={...original,daily:{...original.daily,battleWins:8,sweepRuns:3}},before=JSON.stringify(save);
 const result=claimAllDaily(save,now);
 assert.equal(result.ok,true);assert.equal(result.count,3);
 assert.deepEqual(result.reward,{bones:1550,essence:6});
 assert.equal(result.save.bones,save.bones+1550);assert.equal(result.save.essence,save.essence+6);
 assert.deepEqual(result.save.daily.claimed,["victory","sweep","apex"]);
 assert.equal(JSON.stringify(save),before);
 assert.equal(claimAllDaily(result.save,now).ok,false);
});
test("claim all daily rewards leaves an incomplete board unchanged",()=>{
 const now=Date.UTC(2026,9,20,1,0,0),save=newSave(now),before=JSON.stringify(save);
 const result=claimAllDaily(save,now);
 assert.equal(result.ok,false);assert.equal(JSON.stringify(save),before);
});
test("claim all daily rewards skips already claimed missions and leaves unready missions alone",()=>{
 const now=Date.UTC(2026,9,20,1,0,0),original=newSave(now);
 const save={...original,daily:{...original.daily,battleWins:3,sweepRuns:3,claimed:["victory"]}};
 const result=claimAllDaily(save,now);
 assert.equal(result.ok,true);assert.equal(result.count,1);
 assert.deepEqual(result.reward,{bones:400,essence:2});
 assert.deepEqual(result.save.daily.claimed,["victory","sweep"]);
 assert.equal(result.save.daily.battleWins,3);assert.equal(result.save.daily.sweepRuns,3);
});

test("continuous auto journey moves through hard opponents but never skips stages, replays or terminal stage",()=>{
 const frontier={global:1001,power:999999};
 assert.equal(autoJourneyNext(1000,1000,frontier,1,true,"cautious"),null);
 assert.equal(autoJourneyNext(1000,1000,frontier,1,true,"continuous"),1001);
 assert.equal(autoJourneyNext(1000,1000,frontier,9999999,true,"cautious"),1001);
 assert.equal(autoJourneyNext(1000,1000,frontier,9999999,false,"continuous"),null);
 assert.equal(autoJourneyNext(1000,1001,frontier,9999999,true,"continuous"),null);
 assert.equal(autoJourneyNext(1000,1000,{...frontier,global:1002},9999999,true,"continuous"),null);
 assert.equal(autoJourneyNext(10000,10000,null,9999999,true,"continuous"),null);
 const old=newSave(1000),restored=restore({...old,autoMode:"continuous",stage:2001});
 assert.equal(restored.autoMode,"continuous");assert.equal(restore({...old,autoMode:"garbage"}).autoMode,"cautious");
});
