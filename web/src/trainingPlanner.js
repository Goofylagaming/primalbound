import {GROWTH_BOOSTS,MAX_GROWTH,MAX_PRIME_GROWTH,PRIME_GROWTH_TIER_STEP,PRIME_ESSENCE_COST,growthPercent,primeGrowthPercent} from './growth.js';
import {quoteGrowth} from './growthActions.js';
import {primeGrowthCost} from './primeGrowth.js';
import {unlockedPrimeGrowthCap} from './primeTrialState.js';
export const TRAINING_TARGETS=Object.freeze([...GROWTH_BOOSTS.map(b=>b.at),...Array.from({length:MAX_PRIME_GROWTH/PRIME_GROWTH_TIER_STEP},(_,i)=>MAX_GROWTH+(i+1)*PRIME_GROWTH_TIER_STEP)]);
/** Hypothetical budget only. Never changes eligibility, purchases or save state. */
export function trainingPlan(save,id,target,now=Date.now()){
 const d=save.dinos?.find(d=>d.id===id&&d.owned);if(!d)return {ok:false,reason:'Choose an owned companion.'};
 const natural=growthPercent(d),prime=primeGrowthPercent(d),from=natural+prime;
 if(!TRAINING_TARGETS.includes(target)||target<=from)return {ok:false,reason:'Choose a future training milestone.'};
 const naturalTo=Math.min(MAX_GROWTH,target),primeTo=Math.max(0,target-MAX_GROWTH);let naturalBones=0,shadow={...d};
 for(let level=natural;level<naturalTo;level++){const quote=quoteGrowth({...save,dinos:[shadow]},[id],1);if(!quote.ok)return quote;naturalBones+=quote.cost;shadow={...shadow,level:quote.changes[0].to};}
 let primeBones=0;for(let level=prime;level<primeTo;level++)primeBones+=primeGrowthCost({...d,level:MAX_GROWTH,prime:true,primeGrowth:level});
 const essence=primeTo>0&&!d.prime?PRIME_ESSENCE_COST:0,gates=[];
 if(primeTo>0){
  if(!Number.isSafeInteger(now)||now<0||now>1e14)return {ok:false,reason:'The training clock is unavailable.'};
  if(natural<MAX_GROWTH)gates.push('Reach 100% natural Growth before Prime Growth.');
  if(!d.prime)gates.push('Awaken Prime at 75% natural Growth or higher.');
  if(!(Number.isSafeInteger(save.stage)&&save.stage>10000))gates.push('Clear the full campaign to enter Prime Trials.');
  if(unlockedPrimeGrowthCap(save,now)<primeTo)gates.push('Unlock this Prime Growth tier through Prime Trial Rank '+Math.ceil(primeTo/PRIME_GROWTH_TIER_STEP)+'.');
 }
 const bones=naturalBones+primeBones,bonesShortfall=Math.max(0,bones-(Number(save.bones)||0)),essenceShortfall=Math.max(0,essence-(Number(save.essence)||0));
 return {ok:true,id,from,target,naturalFrom:natural,naturalTo,primeFrom:prime,primeTo,naturalBones,primeBones,bones,essence,bonesShortfall,essenceShortfall,gates,ready:gates.length===0&&!bonesShortfall&&!essenceShortfall,milestones:GROWTH_BOOSTS.filter(b=>b.at>natural&&b.at<=naturalTo)};
}
