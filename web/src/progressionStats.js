const count=(value,cap)=>Number.isSafeInteger(value)&&value>=0?Math.min(cap,value):0;
/** No rewards, mutation or clock dependence. The caller supplies canonical habitat IDs. */
export function progressionStats(save,habitats){
  const roster=Array.isArray(save?.dinos)?save.dinos:[];
  const speciesIds=new Set(roster.filter(d=>d&&typeof (d.speciesId||d.id)==='string').map(d=>d.speciesId||d.id));
  const mastery=Object.entries(save?.speciesMastery||{}).filter(([id])=>speciesIds.has(id)&&!id.startsWith('hybrid-')).map(([,wins])=>count(wins,250));
  const decorations=new Set((Array.isArray(save?.habitatDecorations)?save.habitatDecorations:[]).filter(id=>habitats.includes(id)));
  return {
    riftBest:count(save?.ancientRift?.bestDepth,1000000),
    masteryField:mastery.filter(w=>w>=10).length,
    masteryVeterans:mastery.filter(w=>w>=50).length,
    masteryLegends:mastery.filter(w=>w>=250).length,
    decoratedHabitats:decorations.size,
    totalHatched:count(save?.hatchery?.totalHatched,100000),
    lineageGeneration:Math.max(0,...roster.filter(d=>d?.owned===true&&typeof d.id==='string'&&d.id.startsWith('bred-')&&typeof d.speciesId==='string').map(d=>count(d.generation,20)))
  };
}
