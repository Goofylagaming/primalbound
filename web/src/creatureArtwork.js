import {HYBRID_SPECIES} from "./genetics.js";
import {MUTANT_BOSSES} from "./mutantBosses.js";

/** Return a creature's own portrait or the species portraits that define its hybrid form. */
export function creatureArtworkSources(id,art){
 const hybrid=HYBRID_SPECIES.find(entry=>entry.id===id);
 if(hybrid){
  const boss=MUTANT_BOSSES.find(entry=>entry.id===hybrid.bossId);
  const sources=boss?.parts?.map(part=>art?.creature?.[part]);
  return sources?.length&&sources.every(Boolean)?sources:null;
 }
 const source=art?.creature?.[id];
 return source?[source]:null;
}

export function hasCreatureArtwork(id,art){return Boolean(creatureArtworkSources(id,art));}
