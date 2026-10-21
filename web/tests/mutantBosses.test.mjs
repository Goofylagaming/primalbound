import test from "node:test";
import assert from "node:assert/strict";
import {MUTANT_BOSSES,mutantForStage} from "../src/mutantBosses.js";
import {encounters,newSave,EXPEDITION_TIERS} from "../src/game.js";
import {createBattle,advanceBattle} from "../src/combatV2.js";

const half=()=>.5;
const findMutation=id=>encounters.find(e=>e.mutation?.id===id);
const party=save=>save.dinos.filter(d=>save.active.includes(d.id));
test("mutated guardian roster has distinct hybrid profiles with deterministic placements",()=>{
 assert.ok(MUTANT_BOSSES.length>=6);
 assert.equal(new Set(MUTANT_BOSSES.map(b=>b.id)).size,MUTANT_BOSSES.length);
 assert.ok(MUTANT_BOSSES.every(b=>b.parts.length>=2&&b.attackName&&b.description&&b.bonus>1&&b.threat>1));
 assert.equal(encounters.length,10000);
 assert.ok(encounters.slice(0,1000).every(e=>!e.mutation),"Never overwrite Tier 1 rewards or bosses");
 assert.equal(encounters[9999].enemy,"THE PRIMALBOUND EMPEROR");
 for(let tier=2;tier<=10;tier++){
  const stages=encounters.slice((tier-1)*1000,tier*1000);
  const mutants=stages.filter(e=>e.mutation);
  assert.ok(mutants.length>=30,"Multiple mutants per tier");
  for(const e of mutants){
   assert.equal(e.boss,true);
   assert.ok(e.power>0&&e.reward>0&&e.shards>0);
   assert.equal(e.enemy,e.mutation.name);
   assert.equal(e.creature,e.mutation.portrait);
  }
 }
 assert.equal(mutantForStage(1,0,20)?.id,mutantForStage(1,0,20)?.id);
 assert.equal(mutantForStage(0,0,20),null);
 assert.equal(mutantForStage(9,19,50),null);
});
test("two-headed rex hits multiple party members and declares the double strike",()=>{
 const e={...findMutation("twin-rex"),power:80};
 assert.ok(e.mutation,"Two-headed Rex has a stage");
 const save=newSave(1000);
 let combat=createBattle(e,party(save),save);
 combat={...combat,enemyHP:1000000,enemyMax:1000000};
 combat=advanceBattle(combat,e,half);
 combat=advanceBattle(combat,e,half);
 assert.equal(combat.last.mutationAbility,"Twin Fang Barrage");
 assert.equal(combat.last.aoe,true);
 assert.ok(combat.feed.some(line=>line.includes("Twin Fang Barrage")));
});
test("rex-raptor chimera camouflages on opening turn, reducing incoming damage",()=>{
 const e={...findMutation("apex-chimera"),power:60};
 assert.ok(e.mutation);
 const save=newSave(1000);
 const starting={...createBattle(e,party(save),save),enemyHP:1000000,enemyMax:1000000};
 const normal=advanceBattle(starting,{...e,mutation:null},half);
 const camouflaged=advanceBattle(starting,e,half);
 assert.ok(camouflaged.last.damage<normal.last.damage);
 assert.ok(camouflaged.feed.some(x=>x.includes("mist")));
});
test("additional variants trigger poison, heavy armour, howls, and rage",()=>{
 for(const id of ["abyss-splicer","ironjaw","void-stalker","frosthowl"]){
  const e={...findMutation(id),power:18};
  assert.ok(e.mutation,"Expected hybrid: "+id);
  const save=newSave(1000);
  let battle={...createBattle(e,party(save),save),enemyHP:1000000,enemyMax:1000000};
  let observed=false;
  for(let n=0;n<4;n++){
   battle=advanceBattle(battle,e,half);
   if(battle.last.mutationAbility===e.mutation.attackName)observed=true;
  }
  assert.equal(observed,true,"Special move activates: "+id);
 }
});

test("mutated bosses move through three combat phases as health drops",()=>{
 const e={...findMutation("twin-rex"),power:10};
 const save=newSave(1000),start=createBattle(e,party(save),save);
 assert.equal(start.mutationPhase,"GUARDING");
 const fractured=advanceBattle({...start,enemyHP:6000,enemyMax:10000},e,half);
 assert.equal(fractured.mutationPhase,"FRACTURED");
 assert.ok(fractured.feed.some(line=>line.includes("FRACTURED")));
 const enrage=advanceBattle({...start,enemyHP:3300,enemyMax:10000},e,half);
 assert.equal(enrage.mutationPhase,"ENRAGED");
 assert.ok(enrage.feed.some(line=>line.includes("ENRAGED")));
});
