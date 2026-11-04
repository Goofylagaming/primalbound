import test from "node:test";import assert from "node:assert/strict";
import {newSave,restore,encounters,species} from "../src/game.js";
import {HYBRID_SPECIES,hybridCost,grantMutantDNA,eligibleDNAStages,normalizeGenetics} from '../src/genetics.js';
import {forgeHybrid,recoverPastDNA} from '../src/geneticsTransactions.js';
const first=encounters.find(e=>e.mutation?.id==="twin-rex"),chimera=encounters.find(e=>e.mutation?.id==="apex-chimera");
test("six unique genetic species fit the standard roster without rewriting existing dinosaurs",()=>{
 assert.equal(HYBRID_SPECIES.length,6);assert.equal(new Set(species.map(x=>x.id)).size,species.length);
 const save=newSave(1000);assert.equal(save.dinos.length,species.length);
 for(const h of HYBRID_SPECIES)assert.equal(save.dinos.find(d=>d.id===h.id).owned,false);
});
test("mutant first clear grants DNA once; replays and uncleared stages cannot duplicate it",()=>{
 const save=newSave(1000);assert.ok(first);assert.equal(grantMutantDNA(save,first).ok,false);
 const completed={...save,stage:first.global+1};
 const awarded=grantMutantDNA(completed,first);assert.equal(awarded.ok,true);
 assert.ok(awarded.amount>=2);assert.equal(completed.genetics.dna["twin-rex"],0);
 assert.equal(grantMutantDNA(awarded.save,first).ok,false);
 assert.equal(restore(awarded.save).genetics.dna["twin-rex"],awarded.amount);
});
test("retroactive first-clear DNA is idempotent and persists across reload",()=>{
 const save={...newSave(1000),stage:3050};
 const expected=encounters.filter(e=>e.mutation&&e.global<3050).length;
 assert.ok(expected>0);assert.equal(eligibleDNAStages(save,encounters),expected);
 const result=recoverPastDNA(save,encounters);assert.equal(result.ok,true);assert.equal(result.stages,expected);
 assert.equal(recoverPastDNA(result.save,encounters).ok,false);assert.equal(eligibleDNAStages(result.save,encounters),0);
 assert.equal(restore(result.save).claimed.length,result.save.claimed.length);
});
test("hybrids cost the correct DNA and resources, cannot purchase twice, stay evolved in cloud saves",()=>{
 assert.ok(chimera);const h=HYBRID_SPECIES.find(x=>x.bossId==="apex-chimera"),cost=hybridCost(h);
 const locked={...newSave(1000),stage:1001,bones:cost.bones*2,shards:cost.shards*2};
 assert.equal(forgeHybrid(locked,h.id).ok,false);
 const enough={...locked,genetics:{dna:{...normalizeGenetics(null).dna,[h.bossId]:cost.dna}}};
 const result=forgeHybrid(enough,h.id);assert.equal(result.ok,true);
 assert.equal(result.save.bones,enough.bones-cost.bones);
 assert.equal(result.save.shards,enough.shards-cost.shards);
 assert.equal(result.save.genetics.dna[h.bossId],0);
 assert.equal(result.save.dinos.find(x=>x.id===h.id).owned,true);
 assert.equal(forgeHybrid(result.save,h.id).ok,false);
 assert.equal(restore(result.save).dinos.find(x=>x.id===h.id).owned,true);
});

test("hybrids have six species-exclusive skills instead of reused vanilla abilities",()=>{
 assert.equal(new Set(HYBRID_SPECIES.map(h=>h.skill)).size,6);
 for(const h of HYBRID_SPECIES)assert.ok(["twin-jaws","camouflage","venom-flood","iron-carapace","predator-frenzy","frost-howl"].includes(h.skill));
});
