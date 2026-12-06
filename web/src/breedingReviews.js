import {breedingPlan,breedEgg,commitBreedingEgg,speciesIdOf} from './breeding.js';
/** Bind only displayed/inherited terms, not the clock or unrelated wallet ticks. */
export function reviewBreeding(save,first,second,catalog,context={},now=Date.now()){
 if(!Number.isSafeInteger(now)||now<0||now>1e14)return {ok:false,reason:'The breeding clock is unavailable.'};
 if(context.battleActive||context.battlePreparing)return {ok:false,reason:'Close the current battle before breeding.'};
 const plan=breedingPlan(save,first,second,catalog,now);if(!plan.ok)return {ok:false,reason:plan.reason};
 const parents=plan.parents.map(d=>[d.id,speciesIdOf(d),d.name,d.level,d.genes,d.mutations,d.generation,d.parents,...(d.recessiveGenome!==undefined?[d.recessiveGenome]:[]),...(d.pattern?[d.pattern]:[]),save.hatchery?.cooldowns?.[d.id]||0]);
 return {ok:true,review:{first,second,token:JSON.stringify([parents,plan.cost,plan.restMs,plan.duration,plan.speciesOutcomes,plan.geneOutcomes,plan.mutations,plan.noMutationChance,plan.generation])}};
}
export function reviewedBreedingAction({planned,catalog,readSave,readContext=()=>({}),commit,clock=Date.now,random=Math.random}){
 const old=planned?.review;if(!planned?.ok||!old)return {ok:false,reason:'Review this breeding pair first.'};
 const check=save=>{const latest=reviewBreeding(save,old.first,old.second,catalog,readContext(),clock());return !latest.ok?latest:JSON.stringify(latest.review)!==JSON.stringify(old)?{ok:false,reason:'This breeding pair changed. Review it again.'}:latest;};
 const initial=check(readSave());if(!initial.ok)return initial;
 let rolled;
 return commit(save=>{const latest=check(save);if(!latest.ok)return latest;if(!rolled)rolled=breedEgg(save,old.first,old.second,catalog,clock(),random);return rolled.ok?{...rolled,save:commitBreedingEgg(save,rolled.egg)}:rolled;});
}
