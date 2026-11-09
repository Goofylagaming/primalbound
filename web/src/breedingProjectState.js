import {GENE_IDS} from './breedingState.js';
export function normalizeBreedingProject(project,catalog){
 if(!catalog.some(species=>species.id===project?.speciesId)||!Array.isArray(project.genes)
  ||project.genes.length!==2||!project.genes.every(gene=>GENE_IDS.has(gene)))return null;
 return {speciesId:project.speciesId,genes:[...project.genes].sort()};
}

