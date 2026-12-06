/**
 * One-time completion caches for the ten 1,000-stage expeditions.
 * Saved via the existing claimed[] array, so older cloud/local saves do not
 * need a schema migration and can collect rewards retroactively.
 */
import {EXPEDITION_TIERS,encounters} from "./game.js";

export function expeditionCacheForTier(tierId){
 const tier=EXPEDITION_TIERS.find(x=>x.id===tierId);
 if(!tier)return null;
 const guardian=encounters[tier.max-1];
 return {
  key:"expedition-tier-"+tier.id+"-cache",
  tierId:tier.id,max:tier.max,
  bones:Math.round(guardian.reward*8),
  essence:Math.round(guardian.essence*12),
  shards:Math.max(10,tier.id*75,Math.round(guardian.shards*15))
 };
}

export function expeditionCacheProgress(save){
 const stage=Number(save?.stage)||0;
 const claimed=Array.isArray(save?.claimed)?save.claimed:[];
 return EXPEDITION_TIERS.map(tier=>{
  const reward=expeditionCacheForTier(tier.id);
  return {...reward,status:claimed.includes(reward.key)?"claimed":stage>reward.max?"ready":"locked"};
 });
}

export function claimReadyExpeditionCaches(save){
 const ready=expeditionCacheProgress(save).filter(cache=>cache.status==="ready");
 if(!ready.length)return {ok:false,reason:"No completed expedition caches are ready to claim."};
 const claimed=Array.isArray(save.claimed)?save.claimed:[];
 return {ok:true,rewards:ready,save:{
  ...save,
  bones:(Number(save.bones)||0)+ready.reduce((total,cache)=>total+cache.bones,0),
  essence:(Number(save.essence)||0)+ready.reduce((total,cache)=>total+cache.essence,0),
  shards:(Number(save.shards)||0)+ready.reduce((total,cache)=>total+cache.shards,0),
  claimed:[...claimed,...ready.map(cache=>cache.key)]
 }};
}

export function claimExpeditionCache(save,tierId){
 const reward=expeditionCacheForTier(tierId);
 if(!reward)return {ok:false,reason:"Unknown expedition tier."};
 if(!save||!Number.isFinite(Number(save.stage))||Number(save.stage)<=reward.max)
  return {ok:false,reason:"Defeat the final guardian at stage "+reward.max+" first."};
 const claimed=Array.isArray(save.claimed)?save.claimed:[];
 if(claimed.includes(reward.key))return {ok:false,reason:"That expedition cache has already been claimed."};
 return {ok:true,reward,save:{
  ...save,
  bones:(Number(save.bones)||0)+reward.bones,
  essence:(Number(save.essence)||0)+reward.essence,
  shards:(Number(save.shards)||0)+reward.shards,
  claimed:[...claimed,reward.key]
 }};
}
