import test from "node:test";
import assert from "node:assert/strict";
import {bossDifficultyFor,bossMechanicFor,EXPEDITION_MILESTONES} from "../src/encounterMilestones.js";
import {encounters,newSave} from "../src/game.js";
import {createBattle,advanceBattle} from "../src/combatV2.js";

const half=()=>.5;
const partyFor=save=>save.dinos.filter(d=>save.active.includes(d.id));
function safeBattle(encounter){
 const save=newSave(1000),battle=createBattle(encounter,partyFor(save),save);
 const units=battle.units.map(unit=>({...unit,hp:1_000_000_000,max:1_000_000_000,attack:1}));
 return {...battle,units,heroHP:units.reduce((sum,unit)=>sum+unit.hp,0),heroMax:units.reduce((sum,unit)=>sum+unit.max,0),enemyHP:1_000_000_000_000,enemyMax:1_000_000_000_000};
}

test("each ranked boss has its own attack pattern, scaling, and readable warning",()=>{
 const levels=[10,50,100,500,1000],profiles=levels.map(level=>bossMechanicFor(encounters[level-1]));
 assert.equal(new Set(profiles.map(profile=>profile.id)).size,5);
 assert.deepEqual(profiles.map(profile=>profile.pattern),["lunge","cleave","sunder","faultline","apex"]);
 for(const profile of profiles)assert.ok(profile.name&&profile.description&&profile.warning&&profile.period>=3);
 const rankPressure=levels.map(level=>bossDifficultyFor(encounters[level-1]));
 for(let i=1;i<rankPressure.length;i++){
  assert.ok(rankPressure[i].healthMultiplier>rankPressure[i-1].healthMultiplier);
  assert.ok(rankPressure[i].attackMultiplier>rankPressure[i-1].attackMultiplier);
 }
 assert.equal(bossDifficultyFor(encounters[0]).healthMultiplier,1);
 assert.equal(bossDifficultyFor(encounters[0]).attackMultiplier,1);
 assert.equal(bossMechanicFor(encounters[0]),null);
 const firstTierElite=bossDifficultyFor(encounters[9]),zenithElite=bossDifficultyFor(encounters[9009]);
 assert.ok(zenithElite.healthMultiplier>firstTierElite.healthMultiplier);
 assert.ok(zenithElite.attackMultiplier>firstTierElite.attackMultiplier);
 assert.equal(EXPEDITION_MILESTONES.length,5);
});

test("boss warnings precede five distinct signature moves and Faultline persists briefly",()=>{
 for(const level of [10,50,100,500,1000]){
  const encounter=encounters[level-1],profile=bossMechanicFor(encounter);
  let battle=safeBattle(encounter);
  for(let round=1;round<profile.period;round++)battle=advanceBattle(battle,encounter,half);
  assert.equal(battle.telegraph,true,"warning before stage "+level+" move");
  assert.equal(battle.telegraphLabel,profile.warning);
  battle=advanceBattle(battle,encounter,half);
  assert.equal(battle.last.mechanicAbility,profile.name);
  assert.equal(battle.telegraph,false);
  assert.equal(battle.last.aoe,["cleave","faultline","apex"].includes(profile.pattern));
  if(profile.pattern==="faultline"){
   assert.equal(battle.groundHazardTurns,2);
   battle=advanceBattle(battle,encounter,half);
   assert.equal(battle.groundHazardTurns,1);
   assert.ok(battle.feed.some(line=>line.includes("Unstable ground dealt")));
  }
 }
});

test("Tier Apex phases change at 60% and 25% health",()=>{
 const encounter=encounters[999];let battle=safeBattle(encounter);
 battle=advanceBattle({...battle,enemyHP:600_000_000_000},encounter,half);
 assert.equal(battle.bossPhase,"ASCENDED");
 assert.equal(battle.bossPhaseLabel,"APEX ASCENDED");
 battle=advanceBattle({...battle,enemyHP:250_000_000_000},encounter,half);
 assert.equal(battle.bossPhase,"ENRAGED");
 assert.equal(battle.bossPhaseLabel,"ENRAGED APEX");
});

test("rank scaling affects only future high-tier rewards and never edits a player save",()=>{
 const legacyApex=encounters[999],tierTwoApex=encounters[1999];
 const originalBones=Math.round(85+legacyApex.global*22+legacyApex.global*19);
 assert.equal(legacyApex.reward,Math.round(originalBones*4));
 const tierTwoBase=Math.round(91000+1000*100+1000*47);
 assert.equal(tierTwoApex.reward,Math.round(tierTwoBase*1.22*1.30));
 assert.equal(tierTwoApex.firstClear.bones,Math.round(tierTwoApex.reward*.9));
 assert.equal(tierTwoApex.firstClear.essence,Math.round(2*4*1.30));
 assert.equal(tierTwoApex.firstClear.shards,Math.round(tierTwoApex.shards*4));
 assert.equal(bossDifficultyFor(tierTwoApex).rewardMultiplier,1.30);

 const save={...newSave(1000),stage:2051,bones:812345,essence:2345,shards:142};
 const before=JSON.stringify(save);
 createBattle(tierTwoApex,partyFor(save),save);
 assert.equal(JSON.stringify(save),before);
});
