import test from "node:test";
import assert from "node:assert/strict";
import {SPECIES_PORTRAITS,PORTRAIT_BATCHES,applySpeciesPortraits} from "../src/speciesPortraits.js";
import {species,art,newSave,restore} from "../src/game.js";
test("Baryonyx and four batches of ten have distinct portraits for real roster IDs",()=>{
 const ids=Object.keys(SPECIES_PORTRAITS),roster=new Set(species.map(d=>d.id));
 assert.equal(ids.length,41);assert.equal(new Set(Object.values(SPECIES_PORTRAITS)).size,ids.length);
 for(const id of ids){assert.ok(roster.has(id),"Unknown portrait species: "+id);assert.ok(/^https:\/\/primalbound-game\.floot\.app\/_cdn\/static\/[^/]+\.png$/.test(SPECIES_PORTRAITS[id])||/^\.\/portraits\/batch4\/[a-z-]+\.svg$/.test(SPECIES_PORTRAITS[id]));}
 assert.ok(SPECIES_PORTRAITS.bary);assert.ok(SPECIES_PORTRAITS.troodon);
});
test("portrait batches are complete, non-overlapping groups with stable creature IDs",()=>{
 assert.deepEqual(PORTRAIT_BATCHES.example,["bary"]);
 for(const name of ["batch1","batch2","batch3","batch4"])assert.equal(PORTRAIT_BATCHES[name].length,10);
 const ledger=Object.values(PORTRAIT_BATCHES).flat();
 assert.equal(new Set(ledger).size,ledger.length);
 assert.deepEqual([...ledger].sort(),Object.keys(SPECIES_PORTRAITS).sort());
 for(const id of ["comps","minmi","deinonychus","sucho","argent","styraco","alberto","deinocheirus","pachyrhino","protoceratops"]){
  assert.ok(PORTRAIT_BATCHES.batch4.includes(id));assert.ok(SPECIES_PORTRAITS[id]);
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
