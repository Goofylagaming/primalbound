import {biomes,encounters,EXPEDITION_TIERS,STAGES_PER_BIOME,campaignPosition} from './game.js';

export function expeditionMapRegions(save,tierIndex){
 const tier=EXPEDITION_TIERS[tierIndex];
 if(!tier)return [];
 const position=campaignPosition(save.stage);
 const discovered=new Set(save.dinos.filter(dino=>dino.owned).map(dino=>dino.speciesId||dino.id));
 for(const [speciesId,parts] of Object.entries(save.researchArchive?.fossils??{})){
  if(Object.values(parts??{}).some(count=>count>0))discovered.add(speciesId);
 }
 return biomes.map((biome,index)=>{
  const first=tier.min+index*STAGES_PER_BIOME;
  const last=first+STAGES_PER_BIOME-1;
  const cleared=Math.max(0,Math.min(STAGES_PER_BIOME,save.stage-first));
  const creatures=new Set(encounters.slice(first-1,last).map(encounter=>encounter.creature));
  return {biome,index,first,last,cleared,
   percent:cleared*100/STAGES_PER_BIOME,
   unlocked:save.stage>=first,
   frontier:save.stage<=encounters.length&&position.tierIndex===tierIndex&&position.biome===index,
   knownSpecies:[...creatures].filter(id=>discovered.has(id)),
   undiscovered:[...creatures].filter(id=>!discovered.has(id)).length,
  };
 });
}
