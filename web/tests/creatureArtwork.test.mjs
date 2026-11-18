import test from "node:test";
import assert from "node:assert/strict";
import {art,species,encounters,newSave} from "../src/game.js";
import {HYBRID_SPECIES,hybridCost,normalizeGenetics} from '../src/genetics.js';
import {forgeHybrid} from '../src/geneticsTransactions.js';
import {createBattle} from "../src/combatV2.js";
import {MUTANT_BOSSES} from "../src/mutantBosses.js";
import {applySpeciesPortraits} from "../src/speciesPortraits.js";
import {creatureArtworkSources,hasCreatureArtwork,encounterArtworkId} from "../src/creatureArtwork.js";

const artWithSpeciesPortraits={...art,creature:{...art.creature}};
applySpeciesPortraits(artWithSpeciesPortraits);

test("playable hybrids prefer their own portrait and retain complete component fallbacks",()=>{
 for(const hybrid of HYBRID_SPECIES){
  const boss=MUTANT_BOSSES.find(entry=>entry.id===hybrid.bossId);
  const dedicated=artWithSpeciesPortraits.creature[hybrid.id];
  const expected=dedicated?[dedicated]:boss.parts.map(part=>artWithSpeciesPortraits.creature[part]);
  assert.ok(expected.every(Boolean),hybrid.name+" component portrait is missing");
  assert.deepEqual(creatureArtworkSources(hybrid.id,artWithSpeciesPortraits),expected,hybrid.name);
  assert.equal(hasCreatureArtwork(hybrid.id,artWithSpeciesPortraits),true,hybrid.name);
 }
});

test("boss aliases resolve the same artwork without adding aliases to the roster or save",()=>{
 const save=newSave(1),before=JSON.stringify(save),catalog=JSON.stringify(artWithSpeciesPortraits);
 for(const hybrid of HYBRID_SPECIES){
  assert.deepEqual(creatureArtworkSources(hybrid.bossId,artWithSpeciesPortraits),creatureArtworkSources(hybrid.id,artWithSpeciesPortraits));
  assert.equal(species.some(entry=>entry.id===hybrid.bossId),false);
  assert.equal(save.dinos.some(entry=>entry.id===hybrid.bossId),false);
 }
 assert.equal(JSON.stringify(save),before);assert.equal(JSON.stringify(artWithSpeciesPortraits),catalog);
});

test("exact art wins over components and incomplete or unknown artwork returns no image",()=>{
 const catalog={creature:{"hybrid-apex-chimera":"chimera.webp",rex:"rex.png",raptor:"raptor.png"}};
 assert.deepEqual(creatureArtworkSources("hybrid-apex-chimera",catalog),["chimera.webp"]);
 assert.deepEqual(creatureArtworkSources("apex-chimera",catalog),["chimera.webp"]);
 delete catalog.creature["hybrid-apex-chimera"];
 assert.deepEqual(creatureArtworkSources("hybrid-apex-chimera",catalog),["rex.png","raptor.png"]);
 assert.deepEqual(creatureArtworkSources("apex-chimera",catalog),["rex.png","raptor.png"]);
 delete catalog.creature.raptor;
 assert.equal(creatureArtworkSources("hybrid-apex-chimera",catalog),null);
 assert.equal(creatureArtworkSources("not-a-species",catalog),null);
 assert.equal(creatureArtworkSources("raptor",null),null);
});

test("regular mutants and special Prime encounters select their canonical portrait identity",()=>{
 for(const boss of MUTANT_BOSSES){
  const encounter={creature:boss.portrait,mutation:boss},before=JSON.stringify(encounter);
  assert.equal(encounterArtworkId(encounter),boss.id);
  assert.deepEqual(creatureArtworkSources(encounterArtworkId(encounter),artWithSpeciesPortraits),creatureArtworkSources("hybrid-"+boss.id,artWithSpeciesPortraits));
  assert.equal(JSON.stringify(encounter),before);
 }
 for(const id of ["apex-chimera","hybrid-apex-chimera"]){
  assert.equal(encounterArtworkId({creature:id,mutation:{id:"prime-veilstalker",special:"camouflage"}}),id);
 }
 assert.equal(encounterArtworkId({creature:"raptor"}),"raptor");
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
