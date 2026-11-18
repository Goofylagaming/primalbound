import {MUTANT_BOSSES} from "./mutantBosses.js";

/** Return a creature's own portrait or the species portraits that define its hybrid form. */
export function creatureArtworkSources(id,art){
 const source=art?.creature?.[id]||art?.creature?.["hybrid-"+id];
 if(source)return [source];
 const boss=MUTANT_BOSSES.find(entry=>entry.id===id||"hybrid-"+entry.id===id);
 const sources=boss?.parts?.map(part=>art?.creature?.[part]);
 return sources?.length&&sources.every(Boolean)?sources:null;
}

/** Mutant identity is presentation-only; special encounters keep their existing creature ID. */
export function encounterArtworkId(encounter){return encounter.mutation?.parts?.length?encounter.mutation.id:encounter.creature;}

export function hasCreatureArtwork(id,art){return Boolean(creatureArtworkSources(id,art));}
