import {GENE_IDS} from './breedingState.js';

export function normalizeBreedingProject(project,catalog){
 if(!catalog.some(species=>species.id===project?.speciesId)||!Array.isArray(project.genes)
  ||project.genes.length!==2||!project.genes.every(gene=>GENE_IDS.has(gene)))return null;
 return {speciesId:project.speciesId,genes:[...project.genes].sort()};
}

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
