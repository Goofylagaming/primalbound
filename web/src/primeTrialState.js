import {weekStart} from "./weeklyContractState.js";
import {MAX_PRIME_GROWTH,PRIME_GROWTH_TIER_STEP} from "./growth.js";

export const PRIME_TRIAL_REPEAT_REWARD_LIMIT=3;
const MAX_CLEAR_COUNT=1_000_000,trialIds=["prime-trial-1","prime-trial-2","prime-trial-3","prime-trial-4","prime-trial-5"];
const masteryUnlocks=[["ward",1],["mender",2],["disruptor",3],["riposte",4],["triple-guard",5]];
const validCount=value=>Number.isSafeInteger(value)?Math.max(0,Math.min(MAX_CLEAR_COUNT,value)):0;
const emptyRepeatClaims=()=>Object.fromEntries(trialIds.map(id=>[id,0]));

export function freshPrimeTrials(now=Date.now()){
 return {version:1,clears:Object.fromEntries(trialIds.map(id=>[id,0])),activeMastery:null,repeatWeek:weekStart(now),repeatClaims:emptyRepeatClaims()};
}

export function normalizePrimeTrials(raw,now=Date.now()){
 const fresh=freshPrimeTrials(now);
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return fresh;
 const clears=Object.fromEntries(trialIds.map(id=>[id,validCount(raw.clears?.[id])]));
 const unlockedMastery=new Set(masteryUnlocks.filter(([,rank])=>clears[trialIds[rank-1]]>0).map(([id])=>id));
 const currentWeek=weekStart(now),validStoredWeek=Number.isSafeInteger(raw.repeatWeek)&&raw.repeatWeek>=0&&raw.repeatWeek<8_000_000_000_000_000&&weekStart(raw.repeatWeek)===raw.repeatWeek;
 const repeatWeek=validStoredWeek&&raw.repeatWeek>currentWeek?raw.repeatWeek:currentWeek,sameWeek=validStoredWeek&&raw.repeatWeek===repeatWeek;
 const repeatClaims=Object.fromEntries(trialIds.map(id=>[id,sameWeek?Math.max(0,Math.min(PRIME_TRIAL_REPEAT_REWARD_LIMIT,Math.floor(Number(raw.repeatClaims?.[id])||0))):0]));
 return {version:1,clears,activeMastery:unlockedMastery.has(raw.activeMastery)?raw.activeMastery:null,repeatWeek,repeatClaims};
}

export function unlockedPrimeGrowthCap(save,now=Date.now()){
 if(!Number.isSafeInteger(save?.stage)||save.stage<=10000)return 0;
 const state=normalizePrimeTrials(save?.primeTrials,now);
 let cap=0;
 for(const id of trialIds.slice(0,Math.ceil(MAX_PRIME_GROWTH/PRIME_GROWTH_TIER_STEP))){
  if((state.clears[id]||0)<1)break;
  cap+=PRIME_GROWTH_TIER_STEP;
 }
 return Math.min(MAX_PRIME_GROWTH,cap);
}
