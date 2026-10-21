import {species,art} from "../src/game.js";
import {applySpeciesPortraits,PORTRAIT_BATCHES} from "../src/speciesPortraits.js";
// Read-only audit. Does not load, write or sync any player save.
const catalogue={...art,creature:{...art.creature}};
applySpeciesPortraits(catalogue);
const missing=species.filter(d=>!catalogue.creature[d.id]).map(({id,species,group})=>({id,species,group}));
console.log(JSON.stringify({totalSpecies:species.length,dedicatedPortraits:species.length-missing.length,missingCount:missing.length,batches:PORTRAIT_BATCHES,nextBatch:missing.slice(0,10),missing},null,2));
