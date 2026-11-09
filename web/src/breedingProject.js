import {normalizeBreedingProject} from './breedingProjectState.js';
export {normalizeBreedingProject} from './breedingProjectState.js';

export function breedingProjectMatches(save,project){
 return save.dinos.filter(dino=>dino.owned&&dino.id.startsWith('bred-')&&dino.speciesId===project.speciesId
  &&dino.genes?.length===2&&[...dino.genes].sort().join('|')===project.genes.join('|'));
}

export function breedingProjectChance(plan,project){
 if(!plan.hasForecast)return null;
 const species=plan.speciesOutcomes.find(outcome=>outcome.id===project.speciesId);
 const genes=plan.geneOutcomes.find(outcome=>outcome.genes.join('|')===project.genes.join('|'));
 return (species?.chance??0)*(genes?.chance??0);
}

export function saveBreedingProject(save,project,catalog){
 const {breedingProject,...rest}=save;
 if(project===null)return {ok:true,save:rest};
 const normalized=normalizeBreedingProject(project,catalog);
 return normalized?{ok:true,save:{...rest,breedingProject:normalized}}:{ok:false,reason:'Choose a species and two valid genes.'};
}
