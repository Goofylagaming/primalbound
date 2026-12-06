export const SPECIES_MASTERY_RANKS=[
 {wins:10,title:'Field Companion'},
 {wins:25,title:'Seasoned Tracker'},
 {wins:50,title:'Veteran Hunter'},
 {wins:100,title:'Expedition Icon'},
 {wins:250,title:'Species Legend'},
];
const maxWins=250;

export function normalizeSpeciesMastery(raw,catalog){
 return Object.fromEntries(catalog.filter(species=>species.group!=='Hybrids'&&Number.isSafeInteger(raw?.[species.id])&&raw[species.id]>0)
  .map(species=>[species.id,Math.min(maxWins,raw[species.id])]));
}

export function recordSpeciesVictory(raw,units,catalog){
 const mastery=normalizeSpeciesMastery(raw,catalog);
 const eligible=new Set(catalog.filter(species=>species.group!=='Hybrids').map(species=>species.id));
 for(const id of new Set(units.map(unit=>unit.speciesId).filter(id=>eligible.has(id)))){
  mastery[id]=Math.min(maxWins,(mastery[id]??0)+1);
 }
 return mastery;
}
