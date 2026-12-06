import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,species,encounters} from "../src/game.js";
import {createBattle} from "../src/combatV2.js";
import {combatPower} from "../src/endgame.js";
import {hatchlingAttackBonus} from "../src/geneBonuses.js";
import {companionCardStats} from "../src/sanctuaryView.js";

const raptor=species.find(entry=>entry.id==="raptor");
const grownRaptor={...newSave().dinos.find(dino=>dino.id==="raptor"),id:"wild-test-adult",speciesId:"raptor",level:100,genes:[],mutations:[],talents:{ferocity:0,fortitude:0,instinct:0}};
const hatchling={...grownRaptor,id:"bred-test-hatchling",generation:1,parents:["rex","tri"]};

test("hatchling attack bonus grows at each ten-percent milestone and gains maturity bonuses at 75% and 100%",()=>{
 assert.equal(hatchlingAttackBonus({...hatchling,level:1}),0);
 assert.equal(hatchlingAttackBonus({...hatchling,level:9}),0);
 assert.equal(hatchlingAttackBonus({...hatchling,level:10}),.02);
 assert.equal(hatchlingAttackBonus({...hatchling,level:50}),.10);
 assert.equal(hatchlingAttackBonus({...hatchling,level:74}),.14);
 assert.equal(hatchlingAttackBonus({...hatchling,level:75}),.19);
 assert.equal(hatchlingAttackBonus({...hatchling,level:99}),.23);
 assert.equal(hatchlingAttackBonus({...hatchling,level:100}),.30);
 assert.equal(hatchlingAttackBonus({...hatchling,level:200}),.30);
 assert.equal(hatchlingAttackBonus({...grownRaptor,level:100}),0);
});

test("fully grown hatchlings gain the bonus in battles, collection stats and combat power",()=>{
 const save=newSave(),adultBattle=createBattle(encounters[0],[grownRaptor],save),hatchlingBattle=createBattle(encounters[0],[hatchling],save);
 assert.ok(hatchlingBattle.units[0].attack>adultBattle.units[0].attack);
 assert.equal(hatchlingBattle.units[0].attack,Math.round(adultBattle.units[0].attack*1.3));
 const adultStats=companionCardStats(grownRaptor,save.inventory),hatchlingStats=companionCardStats(hatchling,save.inventory);
 assert.ok(hatchlingStats.attack>adultStats.attack);
 assert.equal(hatchlingAttackBonus(hatchling),.30);
 assert.ok(combatPower([hatchling],undefined,save.inventory)>combatPower([grownRaptor],undefined,save.inventory));
});

test("existing saved hatchlings earn their level bonus without a save migration",()=>{
 const save=newSave(),restored=restore({...save,dinos:[...save.dinos,hatchling]});
 const savedBaby=restored.dinos.find(dino=>dino.id===hatchling.id);
 assert.equal(savedBaby.level,100);
 assert.equal(savedBaby.atk,hatchling.atk);
 assert.equal(hatchlingAttackBonus(savedBaby),.30);
 assert.equal(Object.hasOwn(savedBaby,"hatchlingAttackBonus"),false);
});
