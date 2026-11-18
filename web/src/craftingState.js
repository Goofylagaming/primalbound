import {CRAFT_QUANTITIES,RECIPES,normalizeWorkshop} from './workshopState.js';
export {CRAFT_QUANTITIES,RECIPES,CRAFTING_QUEUE_MAX,freshWorkshop,normalizeWorkshop} from './workshopState.js';
import {facilityLevel,craftingDuration} from "./facilityState.js";
import {normalizeCampSkills,skillProgress,masteryProgress,xpForLevel,SKILL_CAP} from "./campSkills.js";
import {inventoryCapacity} from "./equipmentCatalog.js";
import {hasClearedCampaignStage} from "./progressionState.js";
export function workshopQueueSlots(save){
 const level=skillProgress(normalizeCampSkills(save.campSkills).skills.crafting).level,bench=facilityLevel(save,'workbench');
 if(level>=30&&bench>=2)return 3;
 if(level>=15||bench>=1)return 2;
 return 1;
}
export function workshopQueueView(save,now=Date.now()){
 const work=normalizeWorkshop(save.workshop),slots=workshopQueueSlots(save);
 const queue=work.queue.map((job,index)=>{
  const recipe=RECIPES.find(r=>r.id===job.recipeId),ready=job.readyAt<=now,started=job.startedAt<=now;
  const progress=ready?100:started?Math.max(0,Math.min(100,(now-job.startedAt)/(job.readyAt-job.startedAt)*100)):0;
  return {...job,recipe,index,ready,started,status:ready?'ready':started?'crafting':'queued',progress,nextMs:ready?0:started?job.readyAt-now:job.startedAt-now};
 });
 return {work,slots,queue,used:queue.length,free:Math.max(0,slots-queue.length),ready:queue.filter(j=>j.ready)};
}
export const finiteBalances=save=>[save?.bones,save?.idle?.herbs??0,save?.idle?.stones??0].every(x=>Number.isFinite(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER);
function reservedOutputs(work){
 return work.queue.reduce((totals,job)=>{
  const r=RECIPES.find(x=>x.id===job.recipeId);
  if(r?.gear)totals.gear+=job.quantity;
  if(r?.output==='tonic')totals.tonics+=job.quantity;
  return totals;
 },{gear:0,tonics:0});
}
export function craftingQuote(save,recipeId,quantity,now=Date.now()){
 const r=RECIPES.find(x=>x.id===recipeId);
 if(!r||!CRAFT_QUANTITIES.includes(quantity))return {ok:false,reason:'Choose a recipe and a quantity of 1, 5 or 10.'};
 const state=normalizeCampSkills(save.campSkills),work=normalizeWorkshop(save.workshop),level=skillProgress(state.skills.crafting).level;
 const mastery=masteryProgress(state.skills.crafting),cost=Object.fromEntries(Object.entries(r.cost).map(([k,v])=>[k,v*quantity]));
 const benchLevel=facilityLevel(save,'workbench'),slots=workshopQueueSlots(save),reserved=reservedOutputs(work);
 const unitMs=craftingDuration(r.seconds*1000,mastery.craftPercent,benchLevel),missing=[];
 if(work.queue.length>=slots)missing.push('Crafting queue full ('+slots+'/'+slots+'). Collect or cancel an order first.');
 if(r.ancientId&&!(save.ancientHunts?.records?.[r.ancientId]?.clears>0))missing.push('Requires the '+r.ancientId.replace(/-/g,' ')+' blueprint from Ancient Hunts.');
 if(r.researchRecipe&&!(save.researchArchive?.projects?.biology>=1))missing.push('Biology I unlocks the Archive Field Tonic.');
 if(cost.insight&&(!Number.isSafeInteger(save.researchArchive?.insight)||save.researchArchive.insight<cost.insight))missing.push('Not enough Research Insight.');
 if(level<r.level)missing.push('Requires Crafting level '+r.level+'.');
 if(!Number.isSafeInteger(save.stage)||save.stage<1||save.stage>10001)missing.push('Invalid campaign progress.');
 if(r.gear&&!hasClearedCampaignStage(save.stage,r.stage))missing.push('Clear campaign stage '+r.stage+' to unlock this gear recipe.');
 else if(!r.gear&&save.stage<r.stage)missing.push('Requires campaign stage '+r.stage+'.');
 if(!finiteBalances(save))missing.push('Invalid resource balances.');
 else if(save.bones<cost.bones||(save.idle.herbs||0)<cost.herbs||(save.idle.stones||0)<cost.stones)missing.push('Not enough Bones, Herbs or Stone.');
 if(r.gear&&(save.inventory?.items?.length||0)+reserved.gear+quantity>inventoryCapacity(save))missing.push('Free '+quantity+' gear slot'+(quantity===1?'':'s')+' before adding this queued batch.');
 if(r.output==='tonic'&&work.tonics+reserved.tonics+quantity>1000000)missing.push('Tonic storage is full.');
 if(!Number.isSafeInteger(now)||now<0||work.serial>=1000000000)missing.push('Invalid crafting state.');
 const last=work.queue.at(-1),startedAt=last?Math.max(now,last.readyAt):now,durationMs=unitMs*quantity,readyAt=startedAt+durationMs;
 if(!Number.isSafeInteger(startedAt)||!Number.isSafeInteger(readyAt))missing.push('Invalid crafting schedule.');
 return {ok:missing.length===0,reason:missing.join(' '),recipe:r,cost,quantity,unitMs,benchLevel,masteryPercent:mastery.craftPercent,facilityPercent:5*benchLevel,durationMs,startedAt,readyAt,queueLength:work.queue.length,queueSchedule:work.queue.map(job=>[job.id,job.readyAt]),queueSlots:slots,xp:Math.min(r.xp*quantity,xpForLevel(SKILL_CAP)-state.skills.crafting.xp)};
}
export function craftingReviewKey(quote,serial){
 if(!quote?.recipe)return null;
 return JSON.stringify([serial,quote.queueLength,quote.queueSlots,quote.recipe.id,quote.quantity,quote.cost,quote.unitMs,quote.durationMs,quote.queueSchedule||[],quote.xp]);
}
