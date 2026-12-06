import {HYBRID_SPECIES,normalizeGenetics,hybridCost,grantMutantDNA} from './genetics.js';
export function recoverPastDNA(save,encounters){
 if(!Array.isArray(encounters)||!Number.isSafeInteger(save?.stage))return {ok:false,reason:"No campaign data."};
 let current=save,total=0,stages=0;
 for(const e of encounters){
  if(e.global>=save.stage)break;
  if(!e.mutation)continue;
  const found=grantMutantDNA(current,e);
  if(found.ok){current=found.save;total+=found.amount;stages++;}
 }
 return stages?{ok:true,save:current,amount:total,stages}:{ok:false,reason:"No DNA awaiting recovery."};
}

export function forgeHybrid(save,id){
 const hybrid=HYBRID_SPECIES.find(x=>x.id===id);
 if(!hybrid)return {ok:false,reason:"Unknown hybrid."};
 const dino=save.dinos?.find(d=>d.id===id);
 if(!dino||dino.owned)return {ok:false,reason:"Hybrid already owned or unavailable."};
 if(save.stage<hybrid.unlock)return {ok:false,reason:"Reach stage "+hybrid.unlock+" to evolve this hybrid."};
 const cost=hybridCost(hybrid),genetics=normalizeGenetics(save.genetics);
 if(genetics.dna[hybrid.bossId]<cost.dna||save.shards<cost.shards||save.bones<cost.bones)
  return {ok:false,reason:"Not enough boss DNA, Mutation Shards or Bones."};
 return {ok:true,hybrid,cost,save:{...save,bones:save.bones-cost.bones,shards:save.shards-cost.shards,
   genetics:{dna:{...genetics.dna,[hybrid.bossId]:genetics.dna[hybrid.bossId]-cost.dna}},
   dinos:save.dinos.map(d=>d.id===id?{...d,owned:true}:d)}};
}
