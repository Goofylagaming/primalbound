import test from "node:test";
import assert from "node:assert/strict";
import {SPECIES_PORTRAITS,applySpeciesPortraits} from "../src/speciesPortraits.js";
import {species,art,newSave,restore} from "../src/game.js";
test("Baryonyx and two batches of ten have distinct hosted portraits for real roster IDs",()=>{
 const ids=Object.keys(SPECIES_PORTRAITS),roster=new Set(species.map(d=>d.id));
 assert.equal(ids.length,21);assert.equal(new Set(Object.values(SPECIES_PORTRAITS)).size,21);
 for(const id of ids){assert.ok(roster.has(id),"Unknown portrait species: "+id);assert.match(SPECIES_PORTRAITS[id],/^https:\/\/primalbound-game\.floot\.app\/_cdn\/static\/[^/]+\.png$/);}
 assert.ok(SPECIES_PORTRAITS.bary);assert.ok(SPECIES_PORTRAITS.troodon);
});
test("portrait installation is idempotent, preserves existing art and does not touch saves",()=>{
 const catalog={creature:{...art.creature,bary:"already-approved-bary.png"}},save=newSave(1000),before=JSON.stringify(save);
 const originalRex=catalog.creature.rex;
 assert.equal(applySpeciesPortraits(catalog),20);
 assert.equal(applySpeciesPortraits(catalog),0);
 assert.equal(catalog.creature.bary,"already-approved-bary.png");assert.equal(catalog.creature.rex,originalRex);
 assert.equal(JSON.stringify(save),before);
 assert.equal(restore(save).dinos.length,save.dinos.length);
 assert.throws(()=>applySpeciesPortraits(null),TypeError);
});
