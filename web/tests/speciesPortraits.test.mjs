import test from "node:test";
import assert from "node:assert/strict";
import {SPECIES_PORTRAITS,PORTRAIT_BATCHES,applySpeciesPortraits} from "../src/speciesPortraits.js";
import {species,art,newSave,restore} from "../src/game.js";
test("Baryonyx, five batches and the Ancient Mammoth have distinct portraits for real roster IDs",()=>{
 const ids=Object.keys(SPECIES_PORTRAITS),roster=new Set(species.map(d=>d.id));
 assert.equal(ids.length,52);assert.equal(new Set(Object.values(SPECIES_PORTRAITS)).size,ids.length);
 for(const id of ids){assert.ok(roster.has(id),"Unknown portrait species: "+id);assert.ok(/^\.\/art\/floot\/[^/]+\.png$/.test(SPECIES_PORTRAITS[id])||/^\.\/portraits\/batch[45]\/[a-z-]+\.svg$/.test(SPECIES_PORTRAITS[id])||SPECIES_PORTRAITS[id]==="./art/ancients/pale-thunderer-v1.png");}
 assert.ok(SPECIES_PORTRAITS.bary);assert.ok(SPECIES_PORTRAITS.troodon);
});
test("portrait batches are complete, non-overlapping groups with stable creature IDs",()=>{
 assert.deepEqual(PORTRAIT_BATCHES.example,["bary"]);
 for(const name of ["batch1","batch2","batch3","batch4","batch5"])assert.equal(PORTRAIT_BATCHES[name].length,10);
 const ledger=Object.values(PORTRAIT_BATCHES).flat();
 assert.equal(new Set(ledger).size,ledger.length);
 assert.deepEqual([...ledger].sort(),Object.keys(SPECIES_PORTRAITS).sort());
 for(const id of ["monolopho","ark-duneback-ceratops","ark-pegomastax","ark-dodo","ark-moschops","ark-titanoboa","ark-megalania","ark-carbonemys","ark-sarcosuchus","ark-kaprosuchus"]){
  assert.ok(PORTRAIT_BATCHES.batch5.includes(id));assert.ok(SPECIES_PORTRAITS[id]);
 }
});
test("portrait installation is idempotent, preserves existing art and does not touch saves",t=>{
 const catalog={creature:{...art.creature,bary:"already-approved-bary.png"}},save=newSave(1000),before=JSON.stringify(save);
 const originalRex=catalog.creature.rex;
 const missing=Object.keys(SPECIES_PORTRAITS).filter(id=>!catalog.creature[id]);
 assert.equal(applySpeciesPortraits(catalog),missing.length);
 assert.equal(applySpeciesPortraits(catalog),0);
 assert.equal(catalog.creature.bary,"already-approved-bary.png");assert.equal(catalog.creature.rex,originalRex);
 assert.equal(JSON.stringify(save),before);
 assert.equal(restore(save).dinos.length,save.dinos.length);
 assert.throws(()=>applySpeciesPortraits(null),TypeError);
 const covered=species.filter(d=>catalog.creature[d.id]).length;
 t.diagnostic("Dedicated portrait coverage: "+covered+"/"+species.length+"; missing: "+(species.length-covered));
});
