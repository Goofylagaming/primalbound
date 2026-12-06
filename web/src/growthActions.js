import {applyBeastcraft} from './fieldSkills.js';
import {growthPercent,growthCost,MAX_GROWTH,GROWTH_BOOSTS,PRIME_GROWTH,PRIME_ESSENCE_COST} from './growth.js';
export function trainGrowth(save,dinoId){
 const d=save.dinos?.find(x=>x.id===dinoId);
 if(!d?.owned)return {ok:false,reason:"Recruit this dinosaur first."};
 if(growthPercent(d)>=MAX_GROWTH)return {ok:false,reason:"Fully grown at 100%."};
 const cost=growthCost(d);
 if(save.bones<cost)return {ok:false,reason:"Requires "+cost.toLocaleString("en-AU")+" Bones."};
 const from=growthPercent(d),to=from+1;
 const unlocked=GROWTH_BOOSTS.filter(x=>x.at>from&&x.at<=to);
 return applyBeastcraft(save,{ok:true,cost,unlocked,save:{...save,bones:save.bones-cost,
  dinos:save.dinos.map(x=>x.id===dinoId?{...x,level:to,atk:x.atk+6,hp:x.hp+35}:x)}},1);
}
/**
 * Preview a growth purchase without mutating the save. "All" purchases apply
 * the requested +1% or +10% to EVERY owned dinosaur that is not fully grown.
 * Total cost reflects each intermediate growth level, capped at 100%.
 */
export function quoteGrowth(save,dinoIds,steps=1){
 if(![1,10].includes(steps))return {ok:false,reason:"Growth increments must be +1% or +10%."};
 const ids=new Set(Array.isArray(dinoIds)?dinoIds:[dinoIds]);
 const chosen=(save.dinos||[]).filter(d=>ids.has(d.id)&&d.owned);
 if(chosen.length===0)return {ok:false,reason:"Select a recruited dinosaur."};
 let total=0,levels=0;
 const changes=chosen.map(d=>{
  const from=growthPercent(d),count=Math.min(steps,MAX_GROWTH-from);
  const cost=count*110*(2*from+count-1)/2;
  total+=cost;levels+=count;
  return {id:d.id,from,to:from+count,count,cost};
 }).filter(x=>x.count>0);
 if(levels===0)return {ok:false,reason:"These dinosaurs are already fully grown.",cost:0,changes:[]};
 return {ok:true,affordable:(Number(save.bones)||0)>=total,cost:total,levels,changes};
}
/** Atomic purchase: if total Bones are insufficient, nobody gets a partial upgrade. */
export function trainGrowthBulk(save,dinoIds,steps=1){
 const quote=quoteGrowth(save,dinoIds,steps);
 if(!quote.ok)return quote;
 if(!quote.affordable)return {ok:false,reason:"Requires "+quote.cost.toLocaleString("en-AU")+" Bones.",cost:quote.cost};
 const byId=new Map(quote.changes.map(x=>[x.id,x]));
 const unlocked=[];
 const dinos=save.dinos.map(d=>{
  const change=byId.get(d.id);
  if(!change)return d;
  for(const reward of GROWTH_BOOSTS)if(reward.at>change.from&&reward.at<=change.to)unlocked.push({dinoId:d.id,...reward});
  return {...d,level:change.to,atk:d.atk+6*change.count,hp:d.hp+35*change.count};
 });
 return applyBeastcraft(save,{ok:true,cost:quote.cost,levels:quote.levels,changes:quote.changes,unlocked,
  save:{...save,bones:save.bones-quote.cost,dinos}},quote.levels);
}
export function awakenPrime(save,dinoId){
 const d=save.dinos?.find(x=>x.id===dinoId);
 if(!d?.owned)return {ok:false,reason:"Recruit this dinosaur first."};
 if(growthPercent(d)<PRIME_GROWTH)return {ok:false,reason:"Requires 75% growth before Prime awakening."};
 if(d.prime)return {ok:false,reason:"This dinosaur has already awakened Prime."};
 if(save.essence<PRIME_ESSENCE_COST)return {ok:false,reason:"Requires 10 Prime Essence."};
 return {ok:true,save:{...save,essence:save.essence-PRIME_ESSENCE_COST,
  dinos:save.dinos.map(x=>x.id===dinoId?{...x,prime:true,hp:x.hp+110,atk:x.atk+25}:x)}};
}
