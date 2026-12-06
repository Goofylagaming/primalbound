import {growthPercent,isPrimeActive,primeGrowthPercent,totalGrowthPercent,MAX_GROWTH,MAX_PRIME_GROWTH,PRIME_GROWTH_TIER_STEP} from './growth.js';
import {unlockedPrimeGrowthCap} from './primeTrials.js';

const validSteps=steps=>steps===1||steps===10;

export function primeGrowthCost(dino){
 return (MAX_GROWTH+primeGrowthPercent(dino))*110;
}

/** Exact, no-spend preview for one fully grown Prime companion. */
export function quotePrimeGrowth(save,dinoId,steps=1,now=Date.now()){
 if(!validSteps(steps))return {ok:false,reason:'Prime Growth increments must be +1% or +10%.'};
 const dino=save.dinos?.find(d=>d.id===dinoId);
 if(!dino?.owned)return {ok:false,reason:'Recruit this dinosaur first.'};
 if(growthPercent(dino)<MAX_GROWTH)return {ok:false,reason:'Reach 100% natural Growth before starting Prime Growth.'};
 if(!isPrimeActive(dino))return {ok:false,reason:'Awaken Prime before starting Prime Growth.'};
 const current=primeGrowthPercent(dino),cap=unlockedPrimeGrowthCap(save,now);
 if(current>=MAX_PRIME_GROWTH)return {ok:false,reason:'Prime Growth is complete at 200% total growth.'};
 if(current>=cap){
  const nextRank=Math.floor(cap/PRIME_GROWTH_TIER_STEP)+1;
  return {ok:false,reason:cap===0?'Clear Prime Trial Rank I to unlock Prime Growth.':'Clear Prime Trial Rank '+nextRank+' to unlock the next Prime Growth tier.'};
 }
 const count=Math.min(steps,cap-current),cost=Array.from({length:count},(_,i)=>(MAX_GROWTH+current+i)*110).reduce((sum,value)=>sum+value,0);
 return {ok:true,affordable:(Number(save.bones)||0)>=cost,id:dinoId,from:current,to:current+count,count,cost,cap,
  totalFrom:totalGrowthPercent(dino),totalTo:totalGrowthPercent(dino)+count,
  tiersCrossed:Array.from({length:count},(_,i)=>current+i+1).filter(value=>value%PRIME_GROWTH_TIER_STEP===0).map(value=>1+value/PRIME_GROWTH_TIER_STEP)};
}

/** Atomic purchase: it never partially charges an unaffordable increment. */
export function trainPrimeGrowth(save,dinoId,steps=1,now=Date.now()){
 const quote=quotePrimeGrowth(save,dinoId,steps,now);
 if(!quote.ok)return quote;
 if(!quote.affordable)return {ok:false,reason:'Requires '+quote.cost.toLocaleString('en-AU')+' Bones.',cost:quote.cost};
 return {ok:true,...quote,save:{...save,bones:(Number(save.bones)||0)-quote.cost,
  dinos:save.dinos.map(d=>d.id===dinoId?{...d,primeGrowth:quote.to}:d)}};
}
