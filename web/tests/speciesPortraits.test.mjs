import test from "node:test";
import assert from "node:assert/strict";
import {SPECIES_PORTRAITS,PORTRAIT_BATCHES,STONE_WILD_PORTRAITS,applySpeciesPortraits} from "../src/speciesPortraits.js";
import {species,art,newSave,restore} from "../src/game.js";
test("portrait batches and Stone & Wild artwork use distinct portraits for real roster IDs",()=>{
 const ids=Object.keys(SPECIES_PORTRAITS),roster=new Set(species.map(d=>d.id));
 assert.equal(ids.length,59);assert.equal(new Set(Object.values(SPECIES_PORTRAITS)).size,ids.length);
 for(const id of ids){assert.ok(roster.has(id),"Unknown portrait species: "+id);assert.ok(/^\.\/art\/floot\/[^/]+\.png$/.test(SPECIES_PORTRAITS[id])||/^\.\/portraits\/batch[45]\/[a-z-]+\.svg$/.test(SPECIES_PORTRAITS[id])||/^\.\/art\/stone-wild\/[a-z]+\.webp$/.test(SPECIES_PORTRAITS[id])||SPECIES_PORTRAITS[id]==="./art/ancients/pale-thunderer-v1.png");}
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
test("portrait installation is idempotent, preserves unrelated art and does not touch saves",t=>{
 const catalog={creature:{...art.creature,bary:"already-approved-bary.png"}},save=newSave(1000),before=JSON.stringify(save);
 const originalRex=catalog.creature.rex;
 const missing=Object.keys(SPECIES_PORTRAITS).filter(id=>!catalog.creature[id]);
 const replaced=Object.keys(STONE_WILD_PORTRAITS).filter(id=>catalog.creature[id]&&catalog.creature[id]!==STONE_WILD_PORTRAITS[id]);
 assert.equal(applySpeciesPortraits(catalog),missing.length+replaced.length);
 assert.equal(applySpeciesPortraits(catalog),0);
 assert.equal(catalog.creature.bary,"already-approved-bary.png");assert.equal(catalog.creature.rex,originalRex);
 for(const [id,url] of Object.entries(STONE_WILD_PORTRAITS))assert.equal(catalog.creature[id],url);
 assert.equal(JSON.stringify(save),before);
 assert.equal(restore(save).dinos.length,save.dinos.length);
 assert.throws(()=>applySpeciesPortraits(null),TypeError);
 const covered=species.filter(d=>catalog.creature[d.id]).length;
 t.diagnostic("Dedicated portrait coverage: "+covered+"/"+species.length+"; missing: "+(species.length-covered));
});
