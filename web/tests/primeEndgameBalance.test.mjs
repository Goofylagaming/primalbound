import test from "node:test";
import assert from "node:assert/strict";
import {newSave,encounters} from "../src/game.js";
import {PRIME_TRIALS,primeTrialEncounter} from "../src/primeTrials.js";
import {PRIME_FRONTIER_HUNTS,primeFrontierEncounter} from "../src/primeFrontier.js";
import {SET_EQUIPMENT} from "../src/equipmentSets.js";
import {HYBRID_SPECIES} from "../src/genetics.js";
import {createBattle,advanceBattle} from "../src/combatV2.js";

const now=Date.UTC(2026,9,22,1);
const baseTeam=["rex","tri","raptor"];

function trainedTeam(save,ids,primeGrowth=0){
 const primeId="rex";
 save.dinos=save.dinos.map(dino=>ids.includes(dino.id)?{
  ...dino,owned:true,level:100,atk:dino.atk+99*6+(dino.id===primeId?25:0),
  hp:dino.hp+99*35+(dino.id===primeId?110:0),prime:dino.id===primeId,
  primeGrowth:dino.id===primeId?primeGrowth:0
 }:dino);
 save.active=[...ids];
 save.formation=[...ids];
 return save;
}

function trialSave(rank){
 const save=newSave(now);
 save.stage=encounters.length+1;
 for(let index=0;index<rank-1;index++)save.primeTrials.clears[PRIME_TRIALS[index].id]=1;
 save.primeTrials.activeMastery=rank>1?PRIME_TRIALS[rank-2].mastery:null;
 return trainedTeam(save,baseTeam,25*(rank-1));
}

function frontierSave(rank){
 const save=newSave(now),hybrid=HYBRID_SPECIES[1];
 save.stage=encounters.length+1;
 save.primeTrials.clears=Object.fromEntries(PRIME_TRIALS.map(trial=>[trial.id,1]));
 save.primeFrontier=(1<<(rank-1))-1;
 const ids=rank===4?["rex","tri",hybrid.id]:baseTeam;
 trainedTeam(save,ids,100);
 if(rank===3){
  const pieces=SET_EQUIPMENT.filter(item=>item.expeditionTier===2&&item.setId==="ironhide");
  const slots={};
  for(const [index,item] of pieces.entries()){
   const uid="endgame-set-"+index;
   save.inventory.items.push({uid,baseId:item.id,level:1,obtainedAt:now});
   slots[item.slot]=uid;
  }
  save.inventory.equipped.rex=slots;
 }
 if(rank===5)save.operations.primeTerritoryAncientTrailClears=1;
 return save;
}

function seededRandom(seed){
 let value=seed>>>0;
 return ()=>{
  value=(value*1664525+1013904223)>>>0;
  return value/4294967296;
 };
}

function simulate(encounter,save,seed){
 let battle=createBattle(encounter,save.dinos.filter(dino=>save.active.includes(dino.id)),save),rounds=0;
 const random=seededRandom(seed);
 while(!battle.ended&&rounds<60){
  battle=advanceBattle(battle,encounter,random);
  rounds++;
 }
 return {victory:battle.victory,rounds};
}

test("Prime Trial progression and all Frontier Hunts stay beatable without raising the 200% Growth cap",()=>{
 const challenges=[
  ...PRIME_TRIALS.map(trial=>({name:"Prime Trial rank "+trial.rank,create:()=>primeTrialEncounter(trial.id,encounters),save:()=>trialSave(trial.rank)})),
  ...PRIME_FRONTIER_HUNTS.map(hunt=>({name:"Prime Frontier rank "+hunt.rank,create:()=>primeFrontierEncounter(hunt.id,encounters),save:()=>frontierSave(hunt.rank)}))
 ];

 for(const challenge of challenges){
  const encounter=challenge.create();
  assert.ok(encounter,"Missing encounter data for "+challenge.name);
  const results=Array.from({length:20},(_,index)=>simulate(encounter,challenge.save(),index+1));
  const victories=results.filter(result=>result.victory);
  assert.ok(victories.length>=18,challenge.name+" should be winnable with its unlocked Prime Growth preparation in at least 18/20 seeded runs; got "+victories.length+"/20");
  assert.ok(victories.every(result=>result.rounds<60),challenge.name+" should finish before the 60-round safety limit");
 }
});

