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

export function expeditionLandmarks(region,hunts,fossilSites){
 if(!region.unlocked)return [];
 const landmarks=[{id:'trail',name:region.biome.name+' Survey Camp',clue:'Old trail markers point to a field camp.',at:10,view:'operations',target:{operationType:'camp-expedition'}}];
 if(fossilSites.length)landmarks.push({id:'fossil',name:region.biome.name+' Fossil Bed',clue:'Fragments are visible in a nearby outcrop.',at:25,view:'archive',target:{speciesId:fossilSites[0]}});
 else landmarks.push({id:'fossil',name:region.biome.name+' Fossil Bed',clue:'Clear 25 stages and qualify for a local targeted fossil recovery.',at:25,view:'archive',requiresTarget:true});
 if(hunts.length)landmarks.push({id:'hunt',name:hunts[0].name+' Trail',clue:'Tracks lead away from the region’s final encounter.',at:50,view:'ancients',target:{huntId:hunts[0].id}});
 return landmarks.map(landmark=>({...landmark,discovered:region.cleared>=landmark.at&&!landmark.requiresTarget}));
}
