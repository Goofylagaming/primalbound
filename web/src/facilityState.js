/** Small shared facility state; costs and the building UI stay in the lazy Camp screen. */
export const FACILITY_IDS=['storehouse','workbench','nursery'];
export const FACILITY_MAX_LEVEL=3;
export const BASE_GEAR_CAPACITY=120;
/**
 * Campaign racks. Cleared stages are save.stage - 1. Milestone n is earned at
 * n*100 cleared (stage >= n*100+1). Its tier is the expedition tier of that
 * cleared stage, using the same 1,000-stage bands as expeditionTier() in game.js.
 * Grant = 100 + round(50*(tier-1)/9): 100 in tier 1 through 150 in tier 10.
 * Seven milestones pay their full grant. The eighth would pass the measured cloud
 * budget, so it is clamped and the total stops at 767. See docs/CAMPAIGN_RACKS_CAPACITY.md.
 */
export const CAMPAIGN_RACK_CAP=767;
export const MAX_GEAR_CAPACITY=BASE_GEAR_CAPACITY+20*FACILITY_MAX_LEVEL+CAMPAIGN_RACK_CAP;
const level=n=>Number.isSafeInteger(n)&&n>=0&&n<=FACILITY_MAX_LEVEL?n:0;
export function campaignRackBonus(stage){
 const cleared=Math.min(10000,Math.max(0,(Math.floor(Number(stage))||0)-1));
 let total=0;
 for(let index=1;index<=cleared/100&&total<CAMPAIGN_RACK_CAP;index++){
  const tier=((Math.min(10000,index*100)-1)/1000|0)+1;
  total=Math.min(CAMPAIGN_RACK_CAP,total+100+Math.round(50*(tier-1)/9));
 }
 return total;
}
export function normalizeFacilities(raw){
 const source=raw?.version===1?raw.levels:null;
 return {version:1,levels:Object.fromEntries(FACILITY_IDS.map(id=>[id,level(source?.[id])]))};
}
export const freshFacilities=()=>normalizeFacilities(null);
export const facilityLevel=(save,id)=>FACILITY_IDS.includes(id)&&save?.facilities?.version===1?level(save.facilities.levels?.[id]):0;
export const inventoryCapacity=save=>BASE_GEAR_CAPACITY+20*facilityLevel(save,'storehouse')+campaignRackBonus(save?.stage);
export const workshopReduction=save=>5*facilityLevel(save,'workbench');
export const nurseryReduction=save=>10*facilityLevel(save,'nursery');
export const facilityTotal=save=>FACILITY_IDS.reduce((total,id)=>total+facilityLevel(save,id),0);
/** Multiplicative reductions, rounded up to a whole millisecond. Never instant work. */
export const craftingDuration=(baseMs,masteryPercent,benchLevel=0)=>Math.ceil(baseMs*(100-masteryPercent)/100*(100-5*benchLevel)/100);
