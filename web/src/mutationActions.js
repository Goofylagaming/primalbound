import {isPrimeActive} from './growth.js';
import {mutationOf,MUTATION_LIMIT} from './endgame.js';
import {speciesIdOf} from './geneBonuses.js';
export function mutationEligibility(save,dino,species,mutation){
 if(!dino?.owned)return "Recruit this dinosaur first.";
 if(!mutation||!species)return "Unknown mutation or species.";
 const selected=Array.isArray(dino.mutations)?dino.mutations:[];
 if(selected.includes(mutation.id))return "Already equipped.";
 if(selected.length>=MUTATION_LIMIT)return "Three mutations already equipped.";
 if(mutation.diet!=="Any"&&mutation.diet!==species.diet)return "This mutation is incompatible with its diet.";
 if((Number(dino.level)||0)<mutation.minLevel)return "Requires dinosaur level "+mutation.minLevel+".";
 if((Number(save.stage)||0)<mutation.minStage)return "Reach campaign stage "+mutation.minStage+".";
 if(mutation.requiresPrime&&!isPrimeActive(dino))return "Awaken Prime at 75% growth first.";
 if((Number(save.shards)||0)<mutation.shards)return "Not enough mutation shards.";
 if((Number(save.bones)||0)<mutation.bones)return "Not enough Bones.";
 return null;
}
export function acquireMutation(save,dinoId,mutationId,speciesCatalog){
 const d=save.dinos.find(x=>x.id===dinoId),s=speciesCatalog.find(x=>x.id===speciesIdOf(d)),m=mutationOf(mutationId);
 const reason=mutationEligibility(save,d,s,m);if(reason)return {ok:false,reason};
 return {ok:true,mutation:m,save:{...save,shards:save.shards-m.shards,bones:save.bones-m.bones,dinos:save.dinos.map(x=>x.id===dinoId?{...x,mutations:[...(x.mutations||[]),mutationId]}:x)}};
}

