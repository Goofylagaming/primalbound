import test from "node:test";
import assert from "node:assert/strict";
import {art,species,encounters,newSave} from "../src/game.js";
import {HYBRID_SPECIES,hybridCost,normalizeGenetics} from '../src/genetics.js';
import {forgeHybrid} from '../src/geneticsTransactions.js';
import {createBattle} from "../src/combatV2.js";
import {MUTANT_BOSSES} from "../src/mutantBosses.js";
import {applySpeciesPortraits} from "../src/speciesPortraits.js";
import {creatureArtworkSources,hasCreatureArtwork} from "../src/creatureArtwork.js";

const artWithSpeciesPortraits={...art,creature:{...art.creature}};
applySpeciesPortraits(artWithSpeciesPortraits);

test("all playable hybrids have a matching two-species portrait in shared creature views",()=>{
 for(const hybrid of HYBRID_SPECIES){
  const boss=MUTANT_BOSSES.find(entry=>entry.id===hybrid.bossId);
  const expected=boss.parts.map(part=>artWithSpeciesPortraits.creature[part]);
  assert.ok(expected.every(Boolean),hybrid.name+" component portrait is missing");
  assert.deepEqual(creatureArtworkSources(hybrid.id,artWithSpeciesPortraits),expected,hybrid.name);
  assert.equal(hasCreatureArtwork(hybrid.id,artWithSpeciesPortraits),true,hybrid.name);
 }
});

test("Void Stalker and Frosthowl use the species named in their hybrid profiles",()=>{
 assert.deepEqual(MUTANT_BOSSES.find(entry=>entry.id==="void-stalker").parts,["giga","troodon"]);
 assert.deepEqual(MUTANT_BOSSES.find(entry=>entry.id==="frosthowl").parts,["ark-yutyrannus","rex"]);
});

test("Veilstalker is a named, unlockable hybrid that enters combat with its own ability",()=>{
 const hybrid=HYBRID_SPECIES.find(entry=>entry.name==="Veilstalker"),cost=hybridCost(hybrid);
 const base=newSave(1),save={...base,stage:hybrid.unlock,bones:cost.bones,shards:cost.shards,
  genetics:{dna:{...normalizeGenetics(null).dna,[hybrid.bossId]:cost.dna}}};
 const evolved=forgeHybrid(save,hybrid.id);
 assert.equal(hybrid.unlock,1001);
 assert.equal(evolved.ok,true);
 const dino=evolved.save.dinos.find(entry=>entry.id===hybrid.id);
 assert.equal(species.find(entry=>entry.id===hybrid.id).name,"Veilstalker");
 assert.equal(dino.owned,true);
 const battle=createBattle(encounters[0],[dino],evolved.save);
 assert.equal(battle.units[0].name,"Veilstalker");
 assert.equal(battle.units[0].skill,"camouflage");
 assert.equal(battle.units[0].ability,"Predator Veil");
});
